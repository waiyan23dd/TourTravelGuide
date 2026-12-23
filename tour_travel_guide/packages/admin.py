from django.contrib import admin
from .models import *
# Register your models here.
admin.site.register(TravelPackage)
admin.site.register(PackageDestination)
admin.site.register(PackageOrder)