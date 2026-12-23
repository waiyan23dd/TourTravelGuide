from rest_framework import status
from rest_framework.response import Response
from .models import Transportation
from .serializers import TransportationReadSerializer, TransportationWriteSerializer
from common.permissions import IsAdminOrReadOnly
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from .models import TransportationMethod, TransportationFare
from .serializers import (
    TransportationMethodSerializer,
    TransportationFareSerializer
)


@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def transportation_list_create(request):
    if request.method == 'GET':
        transportations = Transportation.objects.all()
        serializer = TransportationReadSerializer(transportations, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = TransportationWriteSerializer(data=request.data)
        if serializer.is_valid():
            transport = serializer.save()
            read_serializer = TransportationReadSerializer(transport)
            return Response(read_serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def transportation_detail(request, pk):
    try:
        transport = Transportation.objects.get(pk=pk)
    except Transportation.DoesNotExist:
        return Response({'detail': 'Transportation not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = TransportationReadSerializer(transport)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = TransportationWriteSerializer(transport, data=request.data)
        if serializer.is_valid():
            updated_transport = serializer.save()
            read_serializer = TransportationReadSerializer(updated_transport)
            return Response(read_serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        transport.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    



@api_view(["GET"])
@permission_classes([IsAuthenticated])
def transportation_methods(request):

    queryset = TransportationMethod.objects.filter(
        is_active=True
    )

    serializer = TransportationMethodSerializer(
        queryset,
        many=True
    )

    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def transportation_fares(request):

    queryset = TransportationFare.objects.filter(
        is_active=True,
        method__is_active=True
    ).select_related(
        "method",
        "from_destination",
        "to_destination"
    )

    destination_id = request.query_params.get(
        "destination_id"
    )

    from_destination_id = request.query_params.get(
        "from_destination_id"
    )

    method_code = request.query_params.get("method")

    if destination_id:
        queryset = queryset.filter(
            to_destination_id=destination_id
        )

    if from_destination_id:
        queryset = queryset.filter(
            from_destination_id=from_destination_id
        )

    if method_code:
        queryset = queryset.filter(
            method__code=method_code.upper()
        )

    serializer = TransportationFareSerializer(
        queryset,
        many=True
    )

    return Response(serializer.data)
