from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from destinations.models import Destination
from .models import ItineraryPlan
from .serializers import (
    ItineraryGenerateRequestSerializer,
    ItineraryPlanListSerializer,
    ManualItineraryRequestSerializer,
    RouteStopsRequestSerializer,
    NearestRoadRequestSerializer,
)
from .services.coordinates import coordinates_for_destination
from .services.manual import create_manual_plan
from .services.planner import generate_and_save_plan
from .services.catalogue import search_planner_catalogue
from .services.routing import (
    OSRMError,
    build_matrices,
    nearest_road,
    optimize_trip,
    route_between,
)



class PlannerCatalogueView(APIView):
    """Search destination and hotel catalogue by city and/or region."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        city = request.query_params.get("city")
        region = request.query_params.get("region")
        region_id = request.query_params.get("region_id")
        if not any([city, region, region_id]):
            return Response(
                {"success": False, "message": "Provide city, region, or region_id."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if sum(bool(x) for x in [city, region, region_id]) > 1:
            return Response(
                {"success": False, "message": "Use only one search filter at a time."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            data = search_planner_catalogue(city=city, region=region, region_id=region_id)
        except (TypeError, ValueError):
            return Response({"success": False, "message": "Invalid location filter."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"success": True, "data": data})


class ItineraryGenerateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ItineraryGenerateRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            plan = generate_and_save_plan(request.user, serializer.validated_data)
        except (ValueError, OSRMError) as exc:
            return Response({"success": False, "message": str(exc), "errors": {}}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        return Response({"success": True, "message": "Database itinerary generated and saved.", "data": {"id": plan.id, **plan.result, "created_at": plan.created_at}}, status=status.HTTP_201_CREATED)


class ManualItineraryCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ManualItineraryRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            plan = create_manual_plan(request.user, serializer.validated_data)
        except (ValueError, OSRMError) as exc:
            return Response({"success": False, "message": str(exc), "errors": {}}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        return Response({"success": True, "message": "Manual itinerary saved.", "data": {"id": plan.id, **plan.result, "created_at": plan.created_at}}, status=status.HTTP_201_CREATED)


def _get_route_destinations(ids):
    destination_map = {
        item.id: item
        for item in Destination.objects.filter(id__in=ids).select_related("location").order_by("id")
    }
    ordered = [destination_map[item_id] for item_id in ids if item_id in destination_map]
    if len(ordered) != len(ids):
        raise ValueError("One or more selected destinations could not be found.")
    coordinates = [coordinates_for_destination(item) for item in ordered]
    if any(coordinate is None for coordinate in coordinates):
        missing = [item.name for item, coordinate in zip(ordered, coordinates) if coordinate is None]
        raise ValueError(f"Add GPS coordinates to these destinations before routing: {', '.join(missing)}")
    return ordered, coordinates


class RoutePreviewView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RouteStopsRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            destinations, coordinates = _get_route_destinations(serializer.validated_data["destination_ids"])
            payload = route_between(coordinates, serializer.validated_data["routing_profile"], alternatives=2, steps=True)
        except (ValueError, OSRMError) as exc:
            return Response({"success": False, "message": str(exc)}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        return Response({
            "success": True,
            "data": {
                "destination_ids": [item.id for item in destinations],
                "destination_names": [item.name for item in destinations],
                "profile": serializer.validated_data["routing_profile"],
                "routes": payload.get("routes", []),
                "waypoints": payload.get("waypoints", []),
                "data_version": payload.get("data_version"),
                "source": "OSRM_ROUTE",
            },
        })


class RouteOptimizeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RouteStopsRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            destinations, coordinates = _get_route_destinations(serializer.validated_data["destination_ids"])
            result = optimize_trip(coordinates, serializer.validated_data["routing_profile"], roundtrip=False, keep_first=True, keep_last=True)
        except (ValueError, OSRMError) as exc:
            return Response({"success": False, "message": str(exc)}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        order = result["order"]
        trip = result["trip"] or {}
        return Response({
            "success": True,
            "data": {
                "ordered_destination_ids": [destinations[index].id for index in order],
                "distance_km": round(float(trip.get("distance", 0)) / 1000, 2),
                "duration_minutes": round(float(trip.get("duration", 0)) / 60, 1),
                "geometry": trip.get("geometry"),
                "waypoints": result["waypoints"],
                "profile": result["profile"],
                "source": result["source"],
            },
        })


class RouteMatrixView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RouteStopsRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            destinations, coordinates = _get_route_destinations(serializer.validated_data["destination_ids"])
            durations, distances, source, warnings = build_matrices(destinations, coordinates, serializer.validated_data["routing_profile"])
        except (ValueError, OSRMError) as exc:
            return Response({"success": False, "message": str(exc)}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        return Response({
            "success": True,
            "data": {
                "destination_ids": [item.id for item in destinations],
                "durations_minutes": durations,
                "distances_km": distances,
                "source": source,
                "warnings": warnings,
            },
        })


class NearestRoadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = NearestRoadRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        destination = get_object_or_404(Destination, pk=serializer.validated_data["destination_id"])
        coordinate = coordinates_for_destination(destination)
        if not coordinate:
            return Response({"success": False, "message": "This destination has no usable GPS coordinates."}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        try:
            candidates = nearest_road(coordinate, serializer.validated_data["routing_profile"], number=3)
        except (ValueError, OSRMError) as exc:
            return Response({"success": False, "message": str(exc)}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        return Response({"success": True, "data": {"destination_id": destination.id, "candidates": candidates, "source": "OSRM_NEAREST"}})


class ItineraryPlanListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        plans = ItineraryPlan.objects.filter(user=request.user).select_related("location", "location__region")
        return Response({"success": True, "data": ItineraryPlanListSerializer(plans, many=True).data})


class ItineraryPlanDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        plan = get_object_or_404(ItineraryPlan, pk=pk, user=request.user)
        return Response({"success": True, "data": {"id": plan.id, "title": plan.title, **plan.result, "preferences": plan.preferences, "created_at": plan.created_at, "updated_at": plan.updated_at}})

    def delete(self, request, pk):
        plan = get_object_or_404(ItineraryPlan, pk=pk, user=request.user)
        plan.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
