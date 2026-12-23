from rest_framework import serializers
from .models import Region, Location


# ==========================================
# 1. Region Serializer
# ==========================================

class RegionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Region
        fields = ['id', 'name']


# ==========================================
# 2. Location Serializers (Read & Write)
# ==========================================

class LocationReadSerializer(serializers.ModelSerializer):
    """
    Used for GET requests:
    Nests the entire Region object for detailed responses.
    """
    region = RegionSerializer(read_only=True)

    class Meta:
        model = Location
        fields = ['id', 'street', 'city', 'postal_code', 'region']


class LocationWriteSerializer(serializers.ModelSerializer):
    """
    Used for POST (Create) and PUT/PATCH (Update) requests:
    Accepts the Region ID (Primary Key) for simplicity.
    """
    region = serializers.PrimaryKeyRelatedField(queryset=Region.objects.all())

    class Meta:
        model = Location
        fields = ['id', 'street', 'city', 'postal_code', 'region']