from django.contrib import admin
from .models import ItineraryPlan, ItineraryDay, ItineraryStop, ItineraryLeg

class ItineraryDayInline(admin.TabularInline):
    model = ItineraryDay
    extra = 0

@admin.register(ItineraryPlan)
class ItineraryPlanAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "user", "location", "number_of_days", "travel_method", "season", "status", "created_at")
    list_filter = ("status", "travel_method", "season", "currency", "created_at")
    search_fields = ("title", "user__email", "location__city")
    inlines = [ItineraryDayInline]

admin.site.register(ItineraryStop)
admin.site.register(ItineraryLeg)
