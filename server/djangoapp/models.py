from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class CarMake(models.Model):
    name = models.CharField(max_length=80, unique=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name


class CarModel(models.Model):
    class BodyType(models.TextChoices):
        CONVERTIBLE = "Convertible", "Convertible"
        COUPE = "Coupe", "Coupe"
        HATCHBACK = "Hatchback", "Hatchback"
        MINIVAN = "Minivan", "Minivan"
        PICKUP = "Pickup", "Pickup"
        SEDAN = "Sedan", "Sedan"
        SUV = "SUV", "SUV"
        TRUCK = "Truck", "Truck"
        WAGON = "Wagon", "Wagon"
        OTHER = "Other", "Other"

    make = models.ForeignKey(CarMake, on_delete=models.CASCADE, related_name="models")
    name = models.CharField(max_length=80)
    body_type = models.CharField(max_length=20, choices=BodyType.choices)
    year = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(2015), MaxValueValidator(2023)],
    )

    class Meta:
        constraints = (
            models.UniqueConstraint(fields=("make", "name", "year"), name="unique_model_year"),
        )

    def __str__(self):
        return f"{self.year} {self.make} {self.name}"
