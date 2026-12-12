from datetime import timedelta
from urllib.parse import parse_qs
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .models import Space
from .throttles import LoginAccountThrottle

User = get_user_model()


class PersianSearchTests(APITestCase):
    fixtures = ["spaces.json"]

    def test_equivalent_spelling_and_combined_filters(self):
        for query in ("افتاب", "آفتاب", "أفتاب", "آفْتَاب", "آفـتاب", "آف\u200cتاب"):
            with self.subTest(query=query):
                result = self.client.get(reverse("spaces"), {"search": query})
                self.assertEqual([space["id"] for space in result.data], ["1"])
        for query in ("شرقي", "شرقی", "شرْقی"):
            self.assertEqual(
                self.client.get(reverse("spaces"), {"search": query}).data[0]["id"], "1",
            )
        self.assertEqual(self.client.get(reverse("spaces"), {"search": "افتاب", "minCapacity": 10}).data, [])
        self.assertEqual(self.client.get(reverse("spaces"), {"search": "افتاب شرقي"}).data[0]["id"], "1")

    def test_stored_variants_diacritics_and_literal_regex(self):
        Space.objects.filter(pk=1).update(name="أفْـتاب كاري ١", description="هم\u200cنشین")
        for query in ("افتاب", "کاری ۱", "كاري 1", "همنشین", "هم نشین"):
            with self.subTest(query=query):
                self.assertEqual(self.client.get(reverse("spaces"), {"search": query}).data[0]["id"], "1")
        for query in (".*", "[", "(a+)+$", "%", "_"):
            self.assertEqual(self.client.get(reverse("spaces"), {"search": query}).data, [])


class SecurityTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(username="security-member", password="old-Strong!928", email="member@example.test")

    def test_token_expires_and_login_renews_it(self):
        token = Token.objects.create(user=self.user)
        Token.objects.filter(pk=token.pk).update(created=timezone.now() - timedelta(days=8))
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        response = self.client.get(reverse("me"))
        self.assertEqual((response.status_code, response.data["code"]), (401, "token_expired"))
        self.client.credentials()
        response = self.client.post(reverse("login"), {
            "username": self.user.username, "password": "old-Strong!928",
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertNotEqual(response.data["token"], token.key)

    def test_persian_validation_and_not_found(self):
        response = self.client.post(reverse("register"), {
            "username": self.user.username, "password": "strong-password!328",
        }, format="json")
        self.assertRegex(response.data["errors"]["username"][0], "[آ-ی]")
        response = self.client.post(reverse("register"), {"username": "brandnew", "password": "Ab!"}, format="json")
        self.assertIn("حداقل 8", response.data["errors"]["password"][0])
        response = self.client.post(reverse("login"), "{", content_type="application/json")
        self.assertEqual(response.data["detail"], "ساختار داده‌های ارسالی معتبر نیست.")
        response = self.client.get(reverse("space-detail", args=[999]))
        self.assertEqual(response.data["detail"], "مورد درخواستی پیدا نشد.")

    @patch.object(LoginAccountThrottle, "THROTTLE_RATES", {"login_account": "2/min"})
    def test_login_account_limit(self):
        body = {"username": self.user.username, "password": "wrong"}
        for _ in range(2):
            self.assertEqual(self.client.post(reverse("login"), body, format="json").status_code, 401)
        self.assertEqual(self.client.post(reverse("login"), body, format="json").status_code, 429)


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    KAVIN_PASSWORD_RESET_URL="https://kavin.example/reset-password",
)
class PasswordResetTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(username="recovery", email="recover@example.test", password="old-Strong!928")

    def test_recovery_unknown_account_same_response_and_single_use(self):
        old_token = Token.objects.create(user=self.user)
        known = self.client.post(reverse("password-reset"), {"email": self.user.email}, format="json")
        unknown = self.client.post(reverse("password-reset"), {"email": "missing@example.test"}, format="json")
        self.assertEqual((known.status_code, known.data), (unknown.status_code, unknown.data))
        self.assertEqual(len(mail.outbox), 1)
        link = mail.outbox[0].body.splitlines()[1]
        credentials = {key: values[0] for key, values in parse_qs(link.split("#", 1)[1]).items()}
        self.assertNotIn("?", link)
        bad = self.client.post(reverse("password-reset-confirm"), {**credentials, "password": "Ab!"}, format="json")
        self.assertEqual(bad.status_code, 400)
        body = {**credentials, "password": "new-Strong!846"}
        self.assertEqual(self.client.post(reverse("password-reset-confirm"), body, format="json").status_code, 200)
        self.assertFalse(Token.objects.filter(pk=old_token.pk).exists())
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(body["password"]))
        self.assertEqual(self.client.post(reverse("password-reset-confirm"), body, format="json").status_code, 400)

    @override_settings(KAVIN_PASSWORD_RESET_URL="")
    def test_unconfigured_mail_reports_unavailable(self):
        self.assertEqual(
            self.client.post(reverse("password-reset"), {"email": self.user.email}, format="json").status_code, 503,
        )

    def test_invalid_token_is_rejected(self):
        response = self.client.post(reverse("password-reset-confirm"), {
            "uid": "bad", "token": "bad", "password": "new-Strong!846",
        }, format="json")
        self.assertEqual(response.status_code, 400)
