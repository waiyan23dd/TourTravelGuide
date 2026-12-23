from django.contrib import admin
from .models import *
# Register your models here.

admin.site.register(RoomType)
admin.site.register(Hotel)
admin.site.register(HotelAvailableRoom)
admin.site.register(HotelImage)
admin.site.register(ContactInfo)