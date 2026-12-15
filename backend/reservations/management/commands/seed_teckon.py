from django.core.management.base import BaseCommand
from django.db import transaction
from reservations.models import Space
from reservations.teckon import catalog


class Command(BaseCommand):
    help = "Create missing TeckOn spaces without overwriting admin changes."

    @transaction.atomic
    def handle(self, *args, **kwargs):
        for item in catalog()["spaces"]:
            kind = {"hall": Space.Type.DESK, "office": Space.Type.OFFICE}.get(item["image"], Space.Type.MEETING)
            Space.objects.get_or_create(venue=item["id"], defaults={
                "name": item["name"], "type": kind, "capacity": item["capacity"],
                "price": item["price"], "description": item["features"],
                "image": f"/images/teckon/{item['image']}.webp",
                "location": "تکآن، ناحیه نوآوری شریف", "area": 0,
                "amenities": [item["features"]], "tag": item["kind"],
            })
