from django.core.management.base import BaseCommand

from djangoapp.models import CarMake, CarModel
from djangoapp.populate import initiate


class Command(BaseCommand):
    help = "Load the starter car makes and model years without replacing existing records."

    def handle(self, *args, **options):
        initiate()
        self.stdout.write(f"Catalog ready: {CarMake.objects.count()} makes, {CarModel.objects.count()} model years.")
