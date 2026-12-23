
from rest_framework import serializers
from .models import TourGuide, GuideUnavailableDate


class TourGuideSerializer(serializers.ModelSerializer):
    class Meta:
        model = TourGuide
        fields = [
            "id", "name", "description",
            "phone", "email", "languages",
            "location", "daily_rate", "is_active"
        ]
        read_only_fields = ["id"]


class GuideUnavailableDateSerializer(serializers.ModelSerializer):
    class Meta:
        model = GuideUnavailableDate
        fields = ["id", "guide", "date"]
        read_only_fields = ["id"]
