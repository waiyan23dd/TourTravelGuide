from rest_framework import serializers
from django.contrib.auth import get_user_model
from destinations.models import Destination
from destinations.serializers import DestinationReadSerializer
from hotels.models import Hotel
from hotels.serializers import HotelReadSerializer
from .models import Review, HotelRating, Favorite

User = get_user_model()


class UserMinimalSerializer(serializers.ModelSerializer):
    """Minimal user serializer for nested responses"""
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'nickname']


# ==========================================
# Review Serializers
# ==========================================

class ReviewReadSerializer(serializers.ModelSerializer):
    """Used for GET requests: Returns nested User and Destination details."""
    user = UserMinimalSerializer(read_only=True)
    destination = DestinationReadSerializer(read_only=True)

    class Meta:
        model = Review
        fields = ['id', 'user', 'destination', 'stars', 'comment', 'date']


class ReviewWriteSerializer(serializers.ModelSerializer):
    """Used for POST, PUT, PATCH requests: Accepts IDs."""
    destination = serializers.PrimaryKeyRelatedField(queryset=Destination.objects.all())

    class Meta:
        model = Review
        fields = ['id', 'destination', 'stars', 'comment']


# ==========================================
# Hotel Rating Serializers
# ==========================================

class HotelRatingReadSerializer(serializers.ModelSerializer):
    """Used for GET requests: Returns nested User and Hotel details."""
    user = UserMinimalSerializer(read_only=True)
    hotel = HotelReadSerializer(read_only=True)

    class Meta:
        model = HotelRating
        fields = ['id', 'user', 'hotel', 'stars', 'comment', 'date']


class HotelRatingWriteSerializer(serializers.ModelSerializer):
    """Used for POST, PUT, PATCH requests: Accepts IDs."""
    hotel = serializers.PrimaryKeyRelatedField(queryset=Hotel.objects.all())

    class Meta:
        model = HotelRating
        fields = ['id', 'hotel', 'stars', 'comment']


# ==========================================
# Favorite Serializers
# ==========================================

class FavoriteReadSerializer(serializers.ModelSerializer):
    """Used for GET requests: Returns nested User and Destination details."""
    user = UserMinimalSerializer(read_only=True)
    destination = DestinationReadSerializer(read_only=True)

    class Meta:
        model = Favorite
        fields = ['id', 'user', 'destination']


class FavoriteWriteSerializer(serializers.ModelSerializer):
    """Used for POST, PUT, PATCH requests: Accepts IDs."""
    destination = serializers.PrimaryKeyRelatedField(queryset=Destination.objects.all())

    class Meta:
        model = Favorite
        fields = ['id', 'destination']