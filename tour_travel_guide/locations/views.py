from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Region, Location
from .serializers import (
    RegionSerializer,
    LocationReadSerializer,
    LocationWriteSerializer,
)
from rest_framework.decorators import permission_classes
from common.permissions import IsAdminOrReadOnly

# ------------------------------------
# Region Views
# ------------------------------------

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def region_list_create(request):
    if request.method == 'GET':
        regions = Region.objects.all()
        serializer = RegionSerializer(regions, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = RegionSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def region_detail(request, pk):
    try:
        region = Region.objects.get(pk=pk)
    except Region.DoesNotExist:
        return Response({'detail': 'Region not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = RegionSerializer(region)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = RegionSerializer(region, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        region.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ------------------------------------
# Location Views
# ------------------------------------

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def location_list_create(request):
    if request.method == 'GET':
        locations = Location.objects.all()
        serializer = LocationReadSerializer(locations, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = LocationWriteSerializer(data=request.data)
        if serializer.is_valid():
            location = serializer.save()
            # Return nested read format in response after creating
            read_serializer = LocationReadSerializer(location)
            return Response(read_serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def location_detail(request, pk):
    try:
        location = Location.objects.get(pk=pk)
    except Location.DoesNotExist:
        return Response({'detail': 'Location not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = LocationReadSerializer(location)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = LocationWriteSerializer(location, data=request.data)
        if serializer.is_valid():
            updated_location = serializer.save()
            read_serializer = LocationReadSerializer(updated_location)
            return Response(read_serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        location.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)