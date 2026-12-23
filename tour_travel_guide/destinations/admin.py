from django.contrib import admin
from .models import *

admin.site.register(Category)
admin.site.register(Season)
admin.site.register(Destination)
admin.site.register(DestinationTag)
admin.site.register(DestinationOccurrence)
admin.site.register(DestinationImage)
admin.site.register(Event)
admin.site.register(DestinationAdmissionPrice)