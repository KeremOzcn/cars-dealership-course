import json

from django.conf import settings
from django.db import transaction

from .models import CarMake, CarModel


@transaction.atomic
def initiate():
    records = settings.BASE_DIR / "database" / "data" / "car_records.json"
    makes = {}
    for car in json.loads(records.read_text(encoding="utf-8"))["cars"]:
        if car["make"] not in makes:
            makes[car["make"]], _ = CarMake.objects.get_or_create(name=car["make"])
        body_type = car["bodyType"]
        model, _ = CarModel.objects.get_or_create(
            make=makes[car["make"]],
            name=car["model"],
            year=car["year"],
            defaults={
                "body_type": (
                    body_type if body_type in CarModel.BodyType.values else CarModel.BodyType.OTHER
                ),
            },
        )
        if model.body_type == CarModel.BodyType.OTHER and body_type in CarModel.BodyType.values:
            model.body_type = body_type
            model.save(update_fields=("body_type",))
