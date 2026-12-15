"""Private dashboards. Never accept a user id or a price from a customer."""
from datetime import time, timedelta
from django.conf import settings

from django.contrib.auth import get_user_model, password_validation
from django.core.exceptions import ValidationError as PasswordError
from django.db import transaction
from django.db.models import Q, Sum, Count
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from . import services, teckon
from .errors import BookingConflict
from .models import Booking, Space, Profile, Plan, Closure, OccupiedSlot
from .serializers import BookingSerializer, UserSerializer, StrictIntegerField

User = get_user_model()


def valid(cls, raw):
    form = cls(data=raw)
    form.is_valid(raise_exception=True)
    return form.validated_data


def manager(user):
    if not user.has_perm("reservations.manage_teckon"):
        raise PermissionDenied("این بخش مخصوص مدیر تکآن است.")


class ProfileForm(serializers.Serializer):
    firstName = serializers.CharField(max_length=150, allow_blank=True)
    lastName = serializers.CharField(max_length=150, allow_blank=True)
    phone = serializers.RegexField(r"^\d{11}$", allow_blank=True)
    email = serializers.EmailField(allow_blank=True, max_length=254)
    current = serializers.CharField(max_length=128, trim_whitespace=False)

    def validate_phone(self, value):
        return teckon.normalize_phone(value) if value else ""


class PasswordForm(serializers.Serializer):
    current = serializers.CharField(max_length=128, trim_whitespace=False)
    password = serializers.CharField(max_length=128, trim_whitespace=False)


class SettingsView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "account_edit"

    @extend_schema(request=dict, responses={200: dict})
    @transaction.atomic
    def post(self, request, action):
        user = User.objects.select_for_update().get(pk=request.user.pk)
        data = valid(PasswordForm if action == "password" else ProfileForm, request.data)
        if not user.check_password(data["current"]):
            raise serializers.ValidationError("رمز فعلی درست نیست.")
        if action == "password":
            if data["current"] == data["password"]:
                raise serializers.ValidationError("رمز تازه باید با رمز فعلی فرق داشته باشد.")
            try:
                password_validation.validate_password(data["password"], user)
            except PasswordError as error:
                raise serializers.ValidationError(error.messages)
            user.set_password(data["password"])
            user.save(update_fields=["password"])
            Token.objects.filter(user=user).delete()
        else:
            if data["email"] and User.objects.exclude(pk=user.pk).filter(email__iexact=data["email"]).exists():
                raise serializers.ValidationError("از ایمیل دیگری استفاده کنید.")
            user.first_name, user.last_name, user.email = data["firstName"], data["lastName"], data["email"]
            user.save(update_fields=["first_name", "last_name", "email"])
            Profile.objects.update_or_create(user=user, defaults={"phone":data["phone"]})
        return Response({"ok": True})


class Plans(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses={200: dict})
    def get(self, request):
        return Response({"plans": list(Plan.objects.filter(active=True).values())})


def live():
    return Q(booking__status="confirmed") | Q(booking__status="pending", booking__expires__gt=timezone.now())


class Month(APIView):
    @extend_schema(parameters=[teckon.Day], responses={200: dict})
    def get(self, request):
        start = valid(teckon.Day, request.query_params)["date"]
        end = start + timedelta(days=29)
        config = teckon.catalog()
        closed = any(start.isoformat() <= d <= end.isoformat() for d in config["closedDates"])
        closed |= services.starts_at(start, time(config["close"])) <= timezone.now()
        busy = OccupiedSlot.objects.filter(live(), date__range=(start, end))
        spaces = []
        for s in Space.objects.filter(Q(venue="hall") | Q(venue__startswith="office-"), is_active=True):
            used = set(busy.filter(space=s).values_list("seat", flat=True))
            if closed or (s.venue != "hall" and used):
                continue
            spaces.append({"id":s.venue,"name":s.name,"capacity":s.capacity,
                           "occupied":sorted(used)})
        return Response({"spaces":spaces,"end":end,"closed":closed,"hour":config["open"],
                         "enabled":settings.TECKON_TEST_PAYMENT})


def records(user, admin):
    qs = Booking.objects.select_related("space", "user")
    if admin:
        manager(user)
        return qs.filter(space__venue__isnull=False)
    return qs.filter(user=user)


def row(b):
    state = b.status
    if state == "pending" and b.expires <= timezone.now():
        state = "expired"
    if state == "confirmed":
        state = BookingSerializer().get_state(b)
    paid = b.paid_at is not None
    return {"id":str(b.pk), "venue":b.space.venue, "name":b.invoice_title or b.space.name,
            "user":b.user.username, "contact":b.contact_name, "phone":b.phone,
            "date":b.date,"end":b.end_date,"start":b.start_time.strftime("%H:%M"),
            "finish":b.end_time.strftime("%H:%M"), "seats":b.seats,"qty":b.guests,
            "plan":b.plan, "total":b.total,"state":state,"created":b.created_at,
            "paid":b.paid_at,"refund":b.cancelled_at if paid else None,
            "expires":b.expires}


class Summary(APIView):
    @extend_schema(responses={200:dict})
    def get(self, request, scope):
        admin = scope == "manage"
        qs = records(request.user, admin)
        day = services.today()
        active = qs.filter(status="confirmed")
        ongoing = active.filter(Q(end_date__gte=day) | Q(end_date=None, date__gte=day))
        future = ongoing.exclude(Q(end_date=None, date=day, end_time__lte=timezone.localtime().time()) |
                                 Q(end_date=day, end_time__lte=timezone.localtime().time()))
        next_items = future.order_by("date","start_time")[:4]
        revenue = active.filter(paid_at__isnull=False).aggregate(amount=Sum("total"))["amount"] or 0
        user = request.user
        data = {"profile":{**UserSerializer(user).data,"firstName":user.first_name,"lastName":user.last_name,
                           "phone":Profile.objects.filter(user=user).values_list("phone",flat=True).first() or ""},
                "today":day,"next":[row(b) for b in next_items],"revenue":revenue,
                "count":future.count(),"memberships":future.exclude(plan="").count(),
                "pending":qs.filter(status="pending", expires__gt=timezone.now()).count(),
                "plans":list((Plan.objects.all() if admin else Plan.objects.filter(active=True)).order_by("price").values())}
        if admin:
            data["spaces"] = list(Space.objects.filter(venue__isnull=False).values("venue","name","price","capacity","is_active"))
            data["closed"] = sorted(set(teckon.catalog()["closedDates"]))
            data["fixed"] = teckon.defaults()["closedDates"]
            data["members"] = qs.values("user_id").distinct().order_by().count()
        return Response(data)


class Filters(serializers.Serializer):
    page = serializers.IntegerField(min_value=1,max_value=1000000,default=1)
    search = serializers.CharField(max_length=100,allow_blank=True,default="")
    section = serializers.ChoiceField(choices=["bookings","payments","memberships","members"],default="bookings")
    date = serializers.DateField(required=False)
    status = serializers.ChoiceField(choices=["all","confirmed","cancelled","pending","expired","void"],default="all")


class History(APIView):
    @extend_schema(parameters=[Filters], responses={200:dict})
    def get(self, request, scope):
        admin = scope == "manage"
        qs = records(request.user, admin)
        f = valid(Filters, request.query_params)
        start = (f["page"]-1)*12
        if f["section"] == "members":
            manager(request.user)
            users = User.objects.filter(pk__in=qs.order_by().values("user_id")).filter(
                Q(username__icontains=f["search"]) | Q(email__icontains=f["search"])).annotate(
                visits=Count("bookings",filter=Q(bookings__space__venue__isnull=False,bookings__status="confirmed")))
            return Response({"count":users.count(),"rows":list(users.order_by("-date_joined").values(
                "username","first_name","last_name","email","visits","date_joined")[start:start+12])})
        if f["section"] == "memberships":
            qs = qs.exclude(plan="")
        if f["section"] == "payments":
            qs = qs.filter(expires__isnull=False)
        if f.get("date"):
            qs = qs.filter(date__lte=f["date"]).filter(Q(end_date__gte=f["date"]) | Q(date=f["date"]))
        if f["status"] in ("expired","pending"):
            qs = qs.filter(status="pending")
            qs = qs.filter(expires__lte=timezone.now()) if f["status"]=="expired" else qs.filter(expires__gt=timezone.now())
        elif f["status"]!="all":
            qs = qs.filter(status=f["status"])
        if f["search"]:
            text = f["search"]
            qs = qs.filter(Q(user__username__icontains=text)|Q(contact_name__icontains=text)|
                           Q(space__name__icontains=text)|Q(id__istartswith=text))
        return Response({"count":qs.count(),"rows":[row(b) for b in qs.order_by("-created_at")[start:start+12]]})


class Change(serializers.Serializer):
    key = serializers.SlugField(max_length=50)
    price = StrictIntegerField(min_value=1,max_value=2147483647)
    active = serializers.BooleanField()


class Management(APIView):
    @extend_schema(request=dict,responses={200:dict})
    @transaction.atomic
    def post(self, request, action):
        manager(request.user)
        if action == "cancel":
            ref = serializers.UUIDField().run_validation(request.data.get("id") if isinstance(request.data,dict) else None)
            booking = get_object_or_404(records(request.user,True),pk=ref)
            services.cancel_booking(booking.user, ref)
        elif action in ("space","plan"):
            data = valid(Change, request.data)
            qs = Space.objects.select_for_update().filter(venue=data["key"]) if action=="space" else Plan.objects.select_for_update().filter(code=data["key"])
            obj = get_object_or_404(qs)
            obj.price = data["price"]
            setattr(obj,"is_active" if action=="space" else "active",data["active"])
            obj.save()
        elif action in ("close","open"):
            date = valid(teckon.Day,request.data)["date"]
            list(Space.objects.select_for_update().filter(venue__isnull=False).order_by("id"))
            if action=="open":
                if date.isoformat() in teckon.defaults()["closedDates"]:
                    raise BookingConflict("این روز در تنظیمات تکآن تعطیل است.")
                Closure.objects.filter(date=date).delete()
            else:
                if OccupiedSlot.objects.filter(live(),space__venue__isnull=False,date=date).exists():
                    raise BookingConflict("برای این روز رزرو یا مهلت پرداخت فعال وجود دارد.")
                Closure.objects.get_or_create(date=date)
        return Response({"ok":True})
