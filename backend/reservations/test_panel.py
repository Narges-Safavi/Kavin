from datetime import timedelta
from django.contrib.auth.models import Permission, User
from django.test import override_settings
from django.core.management import call_command
from django.core.cache import cache
from rest_framework.test import APITestCase
from rest_framework.authtoken.models import Token

from .models import Booking, OccupiedSlot, Space, Profile
from .services import today


@override_settings(TECKON_TEST_PAYMENT=True)
class DashboardTests(APITestCase):
    def setUp(self):
        cache.clear()
        call_command("seed_teckon")
        self.member = User.objects.create_user(username="panel-member")
        self.manager = User.objects.create_user(username="panel-manager")
        self.manager.user_permissions.add(Permission.objects.get(codename="manage_teckon"))
        self.client.force_authenticate(self.member)
        self.start = today() + timedelta(days=2)
        self.data = dict(date=self.start.isoformat(),plan="fixed",space="hall",start=8,
                         qty=1,seats=[11],name="Member",phone="09120000000")

    def post(self,path,**body):
        return self.client.post("/api/v1/"+path+"/",body,format="json")

    def get(self,path,**params):
        return self.client.get("/api/v1/panel/"+path+"/",params)

    def test_role_boundaries(self):
        for path in ["manage","manage/history"]:
            self.assertEqual(self.get(path).status_code,403)
        self.assertEqual(self.get("account/history",section="members").status_code,403)
        for action in ["space","plan","open","close","cancel"]:
            self.assertEqual(self.post("panel/manage/"+action).status_code,403)
        self.client.force_authenticate(None)
        self.assertEqual(self.get("account").status_code,401)

    def test_membership_invoice_and_refund(self):
        ref = self.post("teckon/bookings",**self.data,total=1).json()["ref"]
        self.assertEqual(OccupiedSlot.objects.filter(booking_id=ref).count(),30)
        daily = {**self.data,"date":(self.start+timedelta(days=29)).isoformat()}
        daily.pop("plan")
        self.assertEqual(self.post("teckon/bookings",**daily).status_code,409)
        self.assertEqual(self.post("teckon/test-payment",ref=ref,outcome="paid").status_code,200)
        payment = self.get("account/history",section="payments").json()["rows"][0]
        self.assertTrue(payment["paid"])
        self.assertEqual(payment["total"],4000000)
        self.assertEqual(self.get("account").json()["memberships"],1)
        self.client.force_authenticate(self.manager)
        self.assertEqual(self.get("account/history").json()["count"],0)
        self.assertEqual(self.get("manage/history",search=ref[:8]).json()["count"],1)
        self.assertEqual(self.get("manage/history",section="members").json()["count"],1)
        self.assertEqual(self.post("panel/manage/close",date=daily["date"]).status_code,409)
        self.assertEqual(self.post("panel/manage/cancel",id=ref).status_code,200)
        self.assertEqual(self.get("manage").json()["revenue"],0)
        self.assertTrue(self.get("manage/history").json()["rows"][0]["refund"])
        self.assertEqual(OccupiedSlot.objects.count(),0)

    def test_office_and_rates(self):
        self.client.force_authenticate(self.manager)
        self.assertEqual(self.post("panel/manage/space",key="hall",price=123000,active=True).status_code,200)
        self.assertEqual(Space.objects.get(venue="hall").price,123000)
        self.assertEqual(self.post("panel/manage/plan",key="office",price=27000000,active=True).status_code,200)
        self.client.force_authenticate(self.member)
        data = {**self.data,"plan":"office","space":"office-1","seats":[],"qty":4}
        ref = self.post("teckon/bookings",**data).json()["ref"]
        self.assertEqual(Booking.objects.get(pk=ref).total,27000000)
        self.assertNotIn("office-1",[s["id"] for s in self.get("month",date=self.start).json()["spaces"]])
        self.assertEqual(self.post("teckon/test-payment",ref=ref,outcome="cancelled").status_code,200)
        self.assertEqual(self.get("account/history",section="payments").json()["rows"][0]["state"],"void")
        self.assertEqual(OccupiedSlot.objects.count(),0)

    def test_closure(self):
        self.client.force_authenticate(self.manager)
        for action,expected in [("close",True),("open",False)]:
            self.assertEqual(self.post("panel/manage/"+action,date=self.start).status_code,200)
            self.assertEqual(self.get("month",date=self.start).json()["closed"],expected)

    def test_profile_and_secret_rotation(self):
        current = "only-for-local-tests-747!"
        self.member.set_password(current)
        self.member.save()
        Token.objects.create(user=self.member)
        profile = dict(firstName="آوا",lastName="نوری",phone="۰۹۱۲۰۰۰۰۰۰۰",email="a@example.test")
        self.assertEqual(self.post("panel/account/profile",current="bad",**profile).status_code,400)
        self.assertEqual(self.post("panel/account/profile",current=current,**profile).status_code,200)
        self.assertEqual(Profile.objects.get(user=self.member).phone,"09120000000")
        self.assertEqual(self.post("panel/account/password",current=current,password="123").status_code,400)
        self.assertEqual(self.post("panel/account/password",current=current,password="another-test-662!pt").status_code,200)
        self.assertFalse(Token.objects.filter(user=self.member).exists())
