import logging
from smtplib import SMTPException
from urllib.parse import urlencode

from django.conf import settings
from django.contrib.auth import get_user_model, password_validation
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.db import transaction
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

User = get_user_model()
logger = logging.getLogger(__name__)


class EmailUnavailable(APIException):
    status_code = 503
    default_code = "email_unavailable"
    default_detail = "سرویس ارسال ایمیل در دسترس نیست. کمی بعد دوباره تلاش کنید."


class ResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)


class ResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(max_length=128)
    token = serializers.CharField(max_length=128, trim_whitespace=False)
    password = serializers.CharField(max_length=128, trim_whitespace=False, write_only=True)


class MessageSerializer(serializers.Serializer):
    detail = serializers.CharField()


class PublicResetView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]


class ResetRequestView(PublicResetView):
    throttle_scope = "password_reset"

    @extend_schema(request=ResetRequestSerializer, responses={200: MessageSerializer})
    def post(self, request):
        form = ResetRequestSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        if not settings.KAVIN_PASSWORD_RESET_URL or (
            settings.EMAIL_BACKEND.endswith(".smtp.EmailBackend") and not settings.EMAIL_HOST
        ):
            raise EmailUnavailable()
        for user in User.objects.filter(email__iexact=form.validated_data["email"], is_active=True):
            if not user.has_usable_password():
                continue
            fragment = urlencode({
                "uid": urlsafe_base64_encode(force_bytes(user.pk)),
                "token": default_token_generator.make_token(user),
            })
            link = f"{settings.KAVIN_PASSWORD_RESET_URL}#{fragment}"
            try:
                send_mail(
                    "بازیابی رمز عبور کاوین",
                    f"برای انتخاب رمز تازه، این لینک را باز کنید:\n{link}\n"
                    "لینک تا یک ساعت اعتبار دارد. اگر شما درخواست نداده‌اید، این پیام را نادیده بگیرید.",
                    settings.DEFAULT_FROM_EMAIL, [user.email],
                )
            except (SMTPException, OSError):
                # Avoid logging email contents, reset tokens or SMTP credentials.
                logger.error("Password-reset email delivery failed.")
        return Response({"detail": "اگر حساب فعالی با این ایمیل وجود داشته باشد، لینک بازیابی ارسال می‌شود."})


class ResetConfirmView(PublicResetView):
    throttle_scope = "password_reset_confirm"

    @extend_schema(request=ResetConfirmSerializer, responses={200: MessageSerializer})
    @transaction.atomic
    def post(self, request):
        form = ResetConfirmSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        data = form.validated_data
        try:
            user_id = urlsafe_base64_decode(data["uid"]).decode()
            user = User.objects.select_for_update().get(pk=user_id, is_active=True)
        except (ValueError, UnicodeDecodeError, OverflowError, User.DoesNotExist):
            raise ValidationError({"token": "لینک بازیابی معتبر نیست یا منقضی شده است."}) from None
        if not default_token_generator.check_token(user, data["token"]):
            raise ValidationError({"token": "لینک بازیابی معتبر نیست یا منقضی شده است."})
        try:
            password_validation.validate_password(data["password"], user)
        except DjangoValidationError as exc:
            raise ValidationError({"password": exc.messages}) from exc
        user.set_password(data["password"])
        user.save(update_fields=("password",))
        Token.objects.filter(user=user).delete()
        return Response({"detail": "رمز عبور تغییر کرد. با رمز تازه وارد شوید."})
