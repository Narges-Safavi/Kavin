from datetime import timedelta
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Booking
from .services import today


@override_settings(TECKON_TEST_PAYMENT=True)
class TeckonTests(APITestCase):
    def setUp(self):
        call_command("seed_teckon")
        self.user = get_user_model().objects.create_user("testone")
        self.other = get_user_model().objects.create_user("testtwo")
        self.day = (today()+timedelta(days=1)).isoformat()
        self.base = "/api/v1/teckon/"

    def reserve(self, space="hall", seats=None, start=8):
        if seats is None:
            seats = [1, 60] if space == "hall" else []
        return self.client.post(self.base+"bookings/", dict(space=space, date=self.day,
            qty=2, start=start, seats=seats, name="Test", phone="۰۹۱۲۰۰۰۰۰۰۰"), format="json")

    def pay(self, ref, outcome="paid"):
        return self.client.post(self.base+"test-payment/", dict(ref=ref, outcome=outcome), format="json")

    def test_owner_history_and_release(self):
        self.assertEqual(self.reserve().status_code, 401)
        self.client.force_authenticate(self.user)
        for bad in [[1, 1], [True, 1], [61, 2], [1]]:
            self.assertEqual(self.reserve(seats=bad).status_code, 400)
        hold = self.reserve().json()
        self.assertEqual(hold["amount"], 500000)
        self.assertEqual(self.client.get("/api/v1/bookings/").json()["count"], 0)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.pay(hold["ref"]).status_code, 404)
        self.assertEqual(self.reserve().status_code, 409)
        self.client.force_authenticate(self.user)
        for _ in range(2):
            self.assertEqual(self.pay(hold["ref"]).status_code, 200)
        page = self.client.get("/api/v1/bookings/").json()
        self.assertEqual(page["count"], 1)
        self.assertEqual(page["results"][0]["seats"], [1, 60])
        self.assertEqual(self.client.post("/api/v1/bookings/"+hold["ref"]+"/cancel/").status_code, 200)
        self.assertEqual(self.reserve().status_code, 201)

    def test_rooms_expiry_and_cancel(self):
        self.client.force_authenticate(self.user)
        for key in ["office-1", "office-2", "office-3", "office-4", "meeting", "conference"]:
            hold = self.reserve(key).json()
            self.assertEqual(self.reserve(key).status_code, 409)
            self.assertEqual(self.pay(hold["ref"], "cancelled").status_code, 200)
            self.assertEqual(self.reserve(key).status_code, 201)
        ref = self.reserve().json()["ref"]
        Booking.objects.filter(pk=ref).update(expires=timezone.now())
        self.assertEqual(self.pay(ref).status_code, 409)
        self.assertEqual(self.reserve().status_code, 201)

    @override_settings(TECKON_TEST_PAYMENT=False)
    def test_disabled(self):
        self.client.force_authenticate(self.user)
        self.assertEqual(self.reserve().status_code, 403)


from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from django.db import close_old_connections, connection, connections
from django.test import TransactionTestCase
from rest_framework.test import APIClient


@override_settings(TECKON_TEST_PAYMENT=True)
class SeatRaceTests(TransactionTestCase):
    def test_same_seat_two_accounts(self):
        call_command("seed_teckon")
        if connection.vendor == "sqlite" and connection.creation.is_in_memory_db(connection.settings_dict["NAME"]):
            self.skipTest("Set KAVIN_TEST_SQLITE_FILE=1 for SQLite concurrency testing.")
        user_ids = [get_user_model().objects.create_user(username=f"racer-{i}").pk for i in range(2)]
        payload = dict(space="hall", date=(today()+timedelta(days=1)).isoformat(),
                       qty=1, start=8, seats=[42], name="Test", phone="09120000000")
        barrier = Barrier(2)

        def reserve(user_id):
            close_old_connections()
            try:
                client = APIClient()
                client.force_authenticate(get_user_model().objects.get(pk=user_id))
                barrier.wait(timeout=10)
                return client.post("/api/v1/teckon/bookings/", payload, format="json").status_code
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(reserve, user_ids)), [201, 409])
        self.assertEqual(Booking.objects.count(), 1)
        self.assertEqual(Booking.objects.get().seats, [42])
