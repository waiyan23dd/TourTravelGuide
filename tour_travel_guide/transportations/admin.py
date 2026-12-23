
from django.contrib import admin
from .models import (
    Transportation,
    TransportationMethod,
    TransportationFare
)


@admin.register(Transportation)
class TransportationAdmin(admin.ModelAdmin):
    list_display = (
        "id", "type", "location", "price"
    )
    list_filter = ("type", "location")


@admin.register(TransportationMethod)
class TransportationMethodAdmin(admin.ModelAdmin):
    list_display = (
        "code",
        "name",
        "routing_profile",
        "fare_basis",
        "is_active"
    )

    list_filter = (
        "routing_profile",
        "fare_basis",
        "is_active"
    )

    search_fields = ("code", "name")


@admin.register(TransportationFare)
class TransportationFareAdmin(admin.ModelAdmin):
    list_display = (
        "method",
        "from_destination",
        "origin_label",
        "to_destination",
        "fare_min",
        "fare_max",
        "currency",
        "is_active"
    )

    list_filter = (
        "method",
        "currency",
        "is_active"
    )

    search_fields = (
        "origin_label",
        "from_destination__name",
        "to_destination__name"
    )

  
