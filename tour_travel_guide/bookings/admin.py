from django.contrib import admin

from .models import Booking,TransportationReservation

admin.site.register(TransportationReservation)
admin.site.register(Booking)