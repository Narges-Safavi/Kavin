"""TeckOn uses the same user, bookings, unique inventory and cancellation as Kavin."""
import json
from datetime import time, timedelta
from pathlib import Path

from django.conf import settings
from django.db import IntegrityError, OperationalError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema

from .errors import BookingConflict
from .models import Booking, OccupiedSlot, Space, Closure, Plan
from .serializers import CalendarDateField, StrictIntegerField
from .services import starts_at, today


def defaults():
    return json.loads((Path(__file__).parent / "teckon.json").read_text(encoding="utf-8-sig"))


def catalog():
    config = defaults()
    config["closedDates"] += [d.isoformat() for d in Closure.objects.filter(date__gte=today()).values_list("date", flat=True)]
    return config


class Day(serializers.Serializer):
    date = CalendarDateField()

    def validate_date(self, value):
        if not today() <= value <= today() + timedelta(days=90):
            raise serializers.ValidationError("تا ۹۰ روز آینده را می‌توانید انتخاب کنید.")
        return value


def normalize_phone(value):
    phone = "".join(str(int(c)) for c in value)
    if not phone.startswith("09"):
        raise serializers.ValidationError("شماره موبایل باید با ۰۹ شروع شود.")
    return phone


class Selection(Day):
    plan = serializers.ChoiceField(choices=["fixed","unlimited","office"], required=False)
    space = serializers.SlugField(max_length=50)
    qty = StrictIntegerField(min_value=1)
    start = StrictIntegerField(min_value=0, max_value=23)
    seats = serializers.ListField(child=StrictIntegerField(min_value=1), default=list, max_length=500)
    name = serializers.CharField(min_length=2, max_length=100)
    phone = serializers.RegexField(r"^\d{11}$", max_length=11)

    def validate_phone(self, value):
        return normalize_phone(value)


class Result(serializers.Serializer):
    ref = serializers.UUIDField()
    outcome = serializers.ChoiceField(choices=["paid", "cancelled"])


def slots(space, day, config):
    if day.isoformat() in config["closedDates"]:
        return []
    now = timezone.now()
    start, end = config["open"], config["close"]
    if now >= starts_at(day, time(end)):
        return []
    taken = list(OccupiedSlot.objects.filter(space=space, date=day).filter(
        Q(booking__status="confirmed") | Q(booking__status="pending", booking__expires__gt=now)
    ).values_list("start_time", "seat"))
    if space.venue == "hall":
        return [{"start": start, "remaining": max(0, space.capacity-len(taken)),
                 "occupiedSeats": sorted(n for _, n in taken)}]
    hours = {t.hour for t, _ in taken}
    if space.venue.startswith("office-"):
        return [{"start": start, "remaining": 0 if hours else space.capacity}]
    return [{"start": h, "remaining": 0 if h in hours else space.capacity}
            for h in range(start, end) if starts_at(day, time(h)) > now]


class Inventory(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(parameters=[Day], responses={200: dict})
    def get(self, request):
        query = Day(data=request.query_params)
        query.is_valid(raise_exception=True)
        day = query.validated_data["date"]
        config = catalog()
        active = {s.venue: s for s in Space.objects.filter(is_active=True, venue__isnull=False)}
        spaces = []
        for item in config["spaces"]:
            s = active.get(item["id"])
            if s:
                spaces.append({**item, "capacity": s.capacity, "price": s.price, "name": s.name,
                               "features": s.description, "slots": slots(s, day, config)})
        return Response({"date": day, "paymentEnabled": settings.TECKON_TEST_PAYMENT, "spaces": spaces, "closed": day.isoformat() in config["closedDates"]})


@transaction.atomic
def reserve(user, data):
    space = get_object_or_404(Space.objects.select_for_update(), venue=data["space"], is_active=True)
    day, qty, seats = data["date"], data["qty"], data["seats"]
    hall = space.venue == "hall"
    if (len(seats) != (qty if hall else 0) or len(set(seats)) != len(seats)
            or any(n > space.capacity for n in seats) or qty > space.capacity):
        raise serializers.ValidationError("تعداد نفرات یا شماره صندلی معتبر نیست.")
    # Lock expired holds before releasing them so payment cannot revive a freed seat.
    expired = list(Booking.objects.select_for_update().filter(
        space=space, status="pending", expires__lte=timezone.now()).values_list("pk", flat=True))
    OccupiedSlot.objects.filter(booking_id__in=expired).delete()
    config = catalog()
    hour = data["start"]
    slot = next((s for s in slots(space, day, config) if s["start"] == hour), None)
    if not slot or qty > slot["remaining"] or set(seats).intersection(slot.get("occupiedSeats", [])):
        raise BookingConflict("این انتخاب دیگر آزاد نیست. موجودی را دوباره بررسی کنید.")
    end = config["close"] if hall or space.venue.startswith("office-") else hour+1
    plan_code = data.get("plan", "")
    dates = [day]
    amount = space.price * (qty if hall else 1)
    title = space.name
    if plan_code:
        plan = get_object_or_404(Plan.objects.select_for_update(), code=plan_code, active=True)
        if not ((hall and qty == 1 and plan.code != "office") or
                (space.venue.startswith("office-") and plan.code == "office")):
            raise serializers.ValidationError("این طرح برای فضای انتخابی معتبر نیست.")
        dates = [day + timedelta(days=i) for i in range(30)]
        if any(d.isoformat() in config["closedDates"] for d in dates):
            raise BookingConflict("در این دوره روز تعطیل وجود دارد. تاریخ دیگری انتخاب کنید.")
        if OccupiedSlot.objects.filter(space=space, date__range=(day, dates[-1]), seat__in=seats or [0]).exists():
            raise BookingConflict("این میز یا دفتر در تمام دوره آزاد نیست.")
        title = plan.title + " · " + space.name
        amount = plan.price
    hold = Booking.objects.create(user=user, space=space, date=day, start_time=time(hour),
        end_time=time(end), guests=qty, seats=seats, contact_name=data["name"], phone=data["phone"],
        total=amount, status="pending", plan=plan_code, invoice_title=title,
        end_date=dates[-1] if plan_code else None,
        expires=timezone.now()+timedelta(minutes=10))
    OccupiedSlot.objects.bulk_create([
        OccupiedSlot(booking=hold, space=space, date=d, start_time=time(hour), seat=n)
        for d in dates for n in seats or [0]])
    return hold


class Reserve(APIView):
    @extend_schema(request=Selection, responses={201: dict})
    def post(self, request):
        if not settings.TECKON_TEST_PAYMENT:
            raise PermissionDenied("درگاه آزمایشی غیرفعال است.")
        form = Selection(data=request.data)
        form.is_valid(raise_exception=True)
        try:
            hold = reserve(request.user, form.validated_data)
        except IntegrityError as exc:
            raise BookingConflict() from exc
        except OperationalError as exc:
            if "locked" not in str(exc).lower():
                raise
            raise BookingConflict("درخواست هم‌زمان دریافت شد. دوباره تلاش کنید.") from exc
        return Response({"ref": str(hold.pk), "seats": hold.seats, "amount": hold.total,
                         "expires": int(hold.expires.timestamp())}, status=201)


class Payment(APIView):
    @extend_schema(request=Result, responses={200: dict})
    @transaction.atomic
    def post(self, request):
        if not settings.TECKON_TEST_PAYMENT:
            raise PermissionDenied("درگاه آزمایشی غیرفعال است.")
        form = Result(data=request.data)
        form.is_valid(raise_exception=True)
        data = form.validated_data
        hold = get_object_or_404(Booking.objects.select_for_update(), pk=data["ref"],
                                 user=request.user, expires__isnull=False)
        if hold.status == "pending":
            if hold.expires <= timezone.now():
                raise BookingConflict("مهلت پرداخت تمام شد. دوباره رزرو کنید.", code="hold_expired")
            if data["outcome"] == "cancelled":
                hold.status = "void"
                hold.save(update_fields=["status"])
                hold.slots.all().delete()
                return Response({"status": "cancelled"})
            hold.status = "confirmed"
            hold.paid_at = timezone.now()
            hold.save(update_fields=["status", "paid_at"])
        elif hold.status != "confirmed" or data["outcome"] != "paid":
            raise BookingConflict("این رزرو قبلاً تعیین تکلیف شده است.")
        return Response({"status": "paid", "code": str(hold.pk)[:8].upper()})
