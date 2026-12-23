
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    TravelPackageViewSet,
    PackageDestinationViewSet,
    package_quote,
    package_orders,
    package_order_detail,
)

router = DefaultRouter()
router.register(
    "packages",
    TravelPackageViewSet,
    basename="packages"
)
router.register(
    "package-destinations",
    PackageDestinationViewSet,
    basename="package-destinations"
)

urlpatterns = [
    path("", include(router.urls)),
    path("package-quote/", package_quote),
    path("package-orders/", package_orders),
    path(
        "package-orders/<int:pk>/",
        package_order_detail
    ),
]
