
from rest_framework import viewsets
from rest_framework.permissions import BasePermission, SAFE_METHODS
from .models import TourGuide, GuideUnavailableDate
from .serializers import (
    TourGuideSerializer,
    GuideUnavailableDateSerializer
)


class PublicReadAdminWrite(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return (
            request.user.is_authenticated
            and request.user.is_staff
        )


class TourGuideViewSet(viewsets.ModelViewSet):
    queryset = TourGuide.objects.select_related("location")
    serializer_class = TourGuideSerializer
    permission_classes = [PublicReadAdminWrite]


class GuideUnavailableDateViewSet(viewsets.ModelViewSet):
    queryset = GuideUnavailableDate.objects.select_related("guide")
    serializer_class = GuideUnavailableDateSerializer
    permission_classes = [PublicReadAdminWrite]
