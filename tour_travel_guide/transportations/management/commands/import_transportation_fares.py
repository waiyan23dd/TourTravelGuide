
import re
from decimal import Decimal, InvalidOperation

from django.core.management.base import BaseCommand, CommandError
from openpyxl import load_workbook

from destinations.models import Destination
from transportations.models import (
    TransportationMethod,
    TransportationFare
)


METHODS = {
    "TRAIN": {
        "name": "Train",
        "profile": "driving",
        "basis": "PER_PERSON",
        "capacity": 1,
        "min": "Train Min (¥)",
        "max": "Train Max (¥)",
        "duration": "Train Duration",
        "frequency": "Train Frequency",
    },
    "BUS": {
        "name": "Bus",
        "profile": "driving",
        "basis": "PER_PERSON",
        "capacity": 1,
        "min": "Bus Min (¥)",
        "max": "Bus Max (¥)",
        "duration": "Bus Duration",
        "frequency": "Bus Frequency",
    },
    "CAR": {
        "name": "Taxi / Car",
        "profile": "driving",
        "basis": "PER_VEHICLE",
        "capacity": 4,
        "min": "Taxi/Car Min (¥)",
        "max": "Taxi/Car Max (¥)",
        "duration": "Taxi/Car Duration",
        "frequency": None,
    },
    "BIKE": {
        "name": "Bicycle",
        "profile": "cycling",
        "basis": "PER_PERSON",
        "capacity": 1,
        "min": "Bicycle Cost (¥)",
        "max": "Bicycle Cost (¥)",
        "duration": "Bicycle Duration",
        "frequency": None,
    },
    "WALK": {
        "name": "Walking",
        "profile": "walking",
        "basis": "PER_PERSON",
        "capacity": 1,
        "min": "Walk Cost (¥)",
        "max": "Walk Cost (¥)",
        "duration": "Walk Duration",
        "frequency": None,
    }
}


def parse_duration(value):
    if value is None:
        return None, None

    text = str(value).strip()

    if "N/A" in text.upper():
        return None, None

    numbers = re.findall(r"\d+", text)

    if not numbers:
        return None, None

    if len(numbers) >= 2:
        return int(numbers[0]), int(numbers[1])

    return int(numbers[0]), int(numbers[0])


def parse_money(value):
    if value is None:
        return None

    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None


class Command(BaseCommand):
    help = "Import transportation fares from the trip planner workbook."

    def add_arguments(self, parser):
        parser.add_argument(
            "--file",
            required=True,
            help="Path to the transportation Excel workbook."
        )

    def handle(self, *args, **options):
        file_path = options["file"]

        try:
            workbook = load_workbook(
                file_path,
                read_only=True,
                data_only=True
            )
        except Exception as exc:
            raise CommandError(
                f"Unable to open workbook: {exc}"
            )

        if "Destinations_Data" not in workbook.sheetnames:
            raise CommandError(
                "Destinations_Data sheet not found."
            )

        sheet = workbook["Destinations_Data"]

        rows = sheet.iter_rows(values_only=True)

        headers = next(rows)

        header_map = {
            str(value).strip(): index
            for index, value in enumerate(headers)
            if value is not None
        }

        required = [
            "Destination Name",
            "Hub Station",
            "Planner Notes"
        ]

        for column in required:
            if column not in header_map:
                raise CommandError(
                    f"Missing Excel column: {column}"
                )

        methods = {}

        for code, config in METHODS.items():
            method, _ = TransportationMethod.objects.update_or_create(
                code=code,
                defaults={
                    "name": config["name"],
                    "routing_profile": config["profile"],
                    "fare_basis": config["basis"],
                    "vehicle_capacity": config["capacity"],
                    "is_active": True
                }
            )
            methods[code] = method

        imported = 0
        skipped = 0

        for row in rows:
            name = row[header_map["Destination Name"]]
            hub = row[header_map["Hub Station"]]

            if not name or not hub:
                skipped += 1
                continue

            destinations = Destination.objects.filter(
                name__iexact=str(name).strip()
            )

            if destinations.count() != 1:
                self.stdout.write(
                    self.style.WARNING(
                        f"Skipped ambiguous/missing destination: {name}"
                    )
                )
                skipped += 1
                continue

            destination = destinations.first()

            planner_note = row[
                header_map["Planner Notes"]
            ] or ""

            for code, config in METHODS.items():

                def cell(column):
                    if not column or column not in header_map:
                        return None
                    return row[header_map[column]]

                frequency = cell(config["frequency"])

                if frequency and "no direct" in str(
                    frequency
                ).lower():
                    skipped += 1
                    continue

                minimum = parse_money(cell(config["min"]))
                maximum = parse_money(cell(config["max"]))

                if minimum is None or maximum is None:
                    skipped += 1
                    continue

                if minimum < 0 or maximum < minimum:
                    skipped += 1
                    continue

                duration_min, duration_max = parse_duration(
                    cell(config["duration"])
                )

                # Do not import unavailable routes represented
                # by N/A durations.
                raw_duration = cell(config["duration"])

                if (
                    raw_duration is None
                    or "N/A" in str(raw_duration).upper()
                    or duration_min is None
                ):
                    skipped += 1
                    continue

                TransportationFare.objects.update_or_create(
                    method=methods[code],
                    from_destination=None,
                    to_destination=destination,
                    origin_label=str(hub).strip(),
                    defaults={
                        "fare_min": minimum,
                        "fare_max": maximum,
                        "currency": "JPY",
                        "duration_min": duration_min,
                        "duration_max": duration_max,
                        "frequency": str(frequency or ""),
                        "source_note": str(planner_note),
                        "is_active": True
                    }
                )

                imported += 1

        workbook.close()

        self.stdout.write(
            self.style.SUCCESS(
                f"Imported/updated: {imported} fare records. "
                f"Skipped: {skipped} records."
            )
        )
