from unittest.mock import Mock, patch
import requests
from django.test import TestCase, override_settings
from destinations.models import Destination
from .services.coordinates import coordinates_for_destination
from .services.routing import build_matrices, optimize_trip, route_between


class DestinationCoordinateParsingTests(TestCase):
    def test_google_maps_at_coordinate(self):
        destination = Destination(url="https://www.google.com/maps/@16.8661,96.1951,15z")
        self.assertEqual(coordinates_for_destination(destination), (16.8661, 96.1951))

    def test_google_maps_query_coordinate(self):
        destination = Destination(url="https://maps.google.com/?q=16.8661,96.1951")
        self.assertEqual(coordinates_for_destination(destination), (16.8661, 96.1951))


class OSRMServiceTests(TestCase):
    coordinates = [(16.8661, 96.1951), (16.8713, 96.1994), (16.8780, 96.2050)]

    @override_settings(
        OSRM_BASE_URL="https://routing.example.test",
        OSRM_API_KEY="test-secret",
        OSRM_API_KEY_PARAM="key",
        OSRM_API_KEY_HEADER="",
    )
    @patch("ai_planner.services.routing.requests.get")
    def test_route_requests_geojson_steps_and_api_key(self, get):
        get.return_value = Mock(
            status_code=200,
            json=lambda: {"code": "Ok", "routes": [{"distance": 1234, "duration": 456, "geometry": {"type": "LineString", "coordinates": []}, "legs": []}], "waypoints": []},
        )
        result = route_between(self.coordinates[:2], "driving")
        self.assertEqual(result["code"], "Ok")
        args, kwargs = get.call_args
        self.assertIn("/route/v1/driving/", args[0])
        self.assertEqual(kwargs["params"]["geometries"], "geojson")
        self.assertEqual(kwargs["params"]["steps"], "true")
        self.assertEqual(kwargs["params"]["key"], "test-secret")

    @patch("ai_planner.services.routing.requests.get")
    def test_trip_uses_osrm_waypoint_order(self, get):
        get.return_value = Mock(
            status_code=200,
            json=lambda: {
                "code": "Ok",
                "waypoints": [
                    {"waypoint_index": 0},
                    {"waypoint_index": 2},
                    {"waypoint_index": 1},
                ],
                "trips": [{"distance": 2000, "duration": 300}],
            },
        )
        result = optimize_trip(self.coordinates, "driving")
        self.assertEqual(result["order"], [0, 2, 1])
        self.assertEqual(result["source"], "OSRM_TRIP")

    @patch("ai_planner.services.routing.requests.get", side_effect=requests.ConnectionError("offline"))
    def test_table_fails_instead_of_returning_fake_road_metrics(self, get):
        from .services.routing import OSRMError
        with self.assertRaises(OSRMError):
            build_matrices([], self.coordinates[:2], "driving")


    @override_settings(OSRM_BASE_URL="")
    def test_missing_osrm_base_url_fails_with_configuration_error(self):
        from .services.routing import OSRMError
        with self.assertRaisesMessage(OSRMError, "OSRM is not configured"):
            build_matrices([], self.coordinates[:2], "driving")


class DatabasePlannerCostSelectionTests(TestCase):
    def setUp(self):
        from datetime import time
        from decimal import Decimal
        from locations.models import Region, Location
        from transportations.models import TransportationMethod, TransportationFare
        from hotels.models import Hotel, RoomType, HotelAvailableRoom

        self.region = Region.objects.create(name="Test Region")
        self.location = Location.objects.create(
            street="1 Test Street",
            city="Tokyo",
            postal_code="100-0001",
            region=self.region,
        )
        self.first = Destination.objects.create(
            name="First Place",
            location=self.location,
            description="First place",
            latitude=Decimal("35.68000000000000000000"),
            longitude=Decimal("139.76000000000000000000"),
            opening_time=time(9, 0),
            closing_time=time(18, 0),
            working_days="Mon-Sun",
        )
        self.second = Destination.objects.create(
            name="Second Place",
            location=self.location,
            description="Second place",
            latitude=Decimal("35.68100000000000000000"),
            longitude=Decimal("139.76100000000000000000"),
            opening_time=time(9, 0),
            closing_time=time(18, 0),
            working_days="Mon-Sun",
        )
        self.bus = TransportationMethod.objects.create(
            code="BUS", name="Bus", routing_profile="driving",
            fare_basis="PER_PERSON", vehicle_capacity=1, sort_order=2,
        )
        self.train = TransportationMethod.objects.create(
            code="TRAIN", name="Train", routing_profile="driving",
            fare_basis="PER_PERSON", vehicle_capacity=1, sort_order=1,
        )
        TransportationFare.objects.create(
            method=self.bus,
            from_destination=self.first,
            to_destination=self.second,
            fare_min=Decimal("220.00"),
            fare_max=Decimal("250.00"),
            currency="JPY",
            duration_min=20,
            duration_max=25,
        )
        TransportationFare.objects.create(
            method=self.train,
            from_destination=self.first,
            to_destination=self.second,
            fare_min=Decimal("180.00"),
            fare_max=Decimal("210.00"),
            currency="JPY",
            duration_min=15,
            duration_max=20,
        )

    def test_all_selects_cheapest_registered_direct_jpy_fare(self):
        from .services.transportation_fares import select_leg_transportation

        selected = select_leg_transportation(
            self.first, self.second, travelers=2, requested_method="ALL", distance_km=5,
        )
        self.assertTrue(selected["available"])
        self.assertEqual(selected["method_code"], "TRAIN")
        self.assertEqual(selected["total_min"], "360.00")
        self.assertEqual(selected["currency"], "JPY")

    def test_hotel_estimate_uses_room_capacity_and_nights(self):
        from decimal import Decimal
        from hotels.models import Hotel, RoomType, HotelAvailableRoom
        from .services.catalogue import select_budget_hotels

        hotel = Hotel.objects.create(
            name="Budget Hotel", location=self.location, description="Affordable stay",
            latitude=Decimal("35.68050000000000000000"),
            longitude=Decimal("139.76050000000000000000"),
        )
        double_room = RoomType.objects.create(name="Double Room Test", max_guests=2)
        HotelAvailableRoom.objects.create(
            hotel=hotel, room_type=double_room, status="AVAILABLE", total=4,
            price=Decimal("100.00"),
        )
        result = select_budget_hotels(
            destinations=[self.first],
            travelers=3,
            nights=2,
            budget_remaining=Decimal("400.00"),
        )
        self.assertIsNotNone(result["selected"])
        self.assertEqual(result["selected"]["rooms_required"], 2)
        self.assertEqual(result["selected"]["total_cost"], 400.0)
