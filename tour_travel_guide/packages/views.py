
from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from destinations.models import DestinationAdmissionPrice
from .models import TravelPackage, PackageDestination, PackageOrder
from .serializers import (
    TravelPackageSerializer,
    PackageDestinationSerializer,
    PackageQuoteSerializer,
    PackageOrderSerializer,
)
from .services import calculate_price
from tour_guides.views import PublicReadAdminWrite


class TravelPackageViewSet(viewsets.ModelViewSet):
    serializer_class = TravelPackageSerializer
    permission_classes = [PublicReadAdminWrite]

    def get_queryset(self):
        queryset = TravelPackage.objects.select_related(
            "location", "hotel", "transportation", "tour_guide"
        ).prefetch_related("itinerary")

        if not self.request.user.is_authenticated or not self.request.user.is_staff:
            queryset = queryset.filter(is_active=True)

        package_type = self.request.query_params.get("type")
        if package_type:
            queryset = queryset.filter(package_type=package_type)

        return queryset.order_by("-created_at")


class PackageDestinationViewSet(viewsets.ModelViewSet):
    queryset = PackageDestination.objects.select_related(
        "package", "destination"
    )
    serializer_class = PackageDestinationSerializer
    permission_classes = [IsAdminUser]


def build_quote(validated):
    package = validated.get("package")

    if package:
        package_type = package.package_type
        hotel = package.hotel
        transportation = package.transportation
        tour_guide = package.tour_guide
        service_fee = package.service_fee
        markup_percent = package.markup_percent

        days = (
            validated["end_date"] - validated["start_date"]
        ).days + 1

        if days != package.duration_days:
            raise ValidationError(
                "Selected dates must match package duration."
            )

        selected = [
            {
                "destination": item.destination,
                "day_number": item.day_number,
                "visit_order": item.visit_order,
                "admission_price": item.admission_price,
            }
            for item in package.itinerary.select_related(
                "destination"
            ).all()
        ]

    else:
        package_type = "CUSTOM"
        hotel = validated.get("hotel")
        transportation = validated.get("transportation")
        tour_guide = validated.get("tour_guide")

        # Server-controlled fees for custom packages
        service_fee = Decimal("2000.00")
        markup_percent = Decimal("10.00")

        selected = []
        for index, item in enumerate(
            validated.get("destinations", []), start=1
        ):
            destination = item["destination"]

            pricing = get_object_or_404(
                DestinationAdmissionPrice,
                destination=destination
            )

            selected.append({
                "destination": destination,
                "day_number": item["day_number"],
                "visit_order": index,
                "admission_price": pricing.price_per_person
            })

    breakdown = calculate_price(
        package_type=package_type,
        start_date=validated["start_date"],
        end_date=validated["end_date"],
        travelers=validated["travelers"],
        hotel=hotel,
        transportation=transportation,
        tour_guide=tour_guide,
        itinerary=selected,
        service_fee=service_fee,
        markup_percent=markup_percent
    )

    itinerary_snapshot = [
        {
            "destination_id": item["destination"].id,
            "destination_name": item["destination"].name,
            "day_number": item["day_number"],
            "visit_order": item["visit_order"],
            "admission_price": str(item["admission_price"])
        }
        for item in selected
    ]

    return {
        "package": package,
        "package_type": package_type,
        "hotel": hotel,
        "transportation": transportation,
        "tour_guide": tour_guide,
        "breakdown": breakdown,
        "itinerary_snapshot": itinerary_snapshot
    }


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def package_quote(request):
    serializer = PackageQuoteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    result = build_quote(serializer.validated_data)

    return Response({
        "price": result["breakdown"],
        "itinerary": result["itinerary_snapshot"]
    })


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def package_orders(request):

    if request.method == "GET":
        orders = PackageOrder.objects.filter(
            user=request.user
        ).order_by("-created_at")

        return Response(
            PackageOrderSerializer(orders, many=True).data
        )

    serializer = PackageQuoteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    with transaction.atomic():
        result = build_quote(serializer.validated_data)

        order = PackageOrder.objects.create(
            user=request.user,
            package=result["package"],
            package_type=result["package_type"],
            start_date=serializer.validated_data["start_date"],
            end_date=serializer.validated_data["end_date"],
            travelers=serializer.validated_data["travelers"],
            hotel=result["hotel"],
            transportation=result["transportation"],
            tour_guide=result["tour_guide"],
            price_breakdown=result["breakdown"],
            itinerary_snapshot=result["itinerary_snapshot"],
            total_price=Decimal(
                result["breakdown"]["total"]
            ),
            status=PackageOrder.Status.PENDING
        )

    return Response(
        PackageOrderSerializer(order).data,
        status=status.HTTP_201_CREATED
    )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def package_order_detail(request, pk):
    order = get_object_or_404(
        PackageOrder,
        pk=pk,
        user=request.user
    )

    if request.method == "GET":
        return Response(PackageOrderSerializer(order).data)

    if order.status != PackageOrder.Status.PENDING:
        raise ValidationError(
            "Only pending orders can be cancelled here."
        )

    order.status = PackageOrder.Status.CANCELLED
    order.save(update_fields=["status"])

    return Response(PackageOrderSerializer(order).data)