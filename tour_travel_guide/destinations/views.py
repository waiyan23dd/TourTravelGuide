from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from django.core.files.storage import default_storage
import os
from rest_framework.decorators import permission_classes
from common.permissions import IsAdminOrReadOnly

from .models import DestinationImage, Destination
from .serializers import DestinationImageSerializer, MultiImageUploadSerializer

from .models import (
    Category,
    Destination,
    DestinationImage,
    DestinationOccurrence,
    DestinationTag,
    Event,
    Season,
)
from .serializers import (
    CategorySerializer,
    DestinationImageSerializer,
    DestinationOccurrenceSerializer,
    DestinationReadSerializer,
    DestinationTagSerializer,
    DestinationWriteSerializer,
    EventDetailSerializer,
    EventSerializer,
    SeasonSerializer,
)



@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
@parser_classes([MultiPartParser, FormParser])
def destination_image_list_create(request):
    if request.method == 'GET':
        # Optional query filter by destination ID: /api/images/?destination=1
        destination_id = request.query_params.get('destination')
        if destination_id:
            images = DestinationImage.objects.filter(destination_id=destination_id)
        else:
            images = DestinationImage.objects.all()

        serializer = DestinationImageSerializer(images, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        upload_serializer = MultiImageUploadSerializer(data=request.data)
        if not upload_serializer.is_valid():
            return Response(upload_serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        destination_id = upload_serializer.validated_data['destination']
        try:
            destination = Destination.objects.get(pk=destination_id)
        except Destination.DoesNotExist:
            return Response({'detail': 'Destination not found'}, status=status.HTTP_404_NOT_FOUND)

        # Retrieve list of uploaded files from request.FILES
        uploaded_files = request.FILES.getlist('images')
        created_images = []

        for uploaded_file in uploaded_files:
            # Construct relative path: destinations/destination_<id>/<filename>
            relative_path = os.path.join('destinations', f'destination_{destination.id}', uploaded_file.name)
            
            # Save file to media folder on disk
            saved_path = default_storage.save(relative_path, uploaded_file)
            
            # Construct accessible URL (e.g., destinations/destination_1/photo.jpg)
            file_url = f"{saved_path}"

            # Create DestinationImage instance
            img_obj = DestinationImage.objects.create(
                destination=destination,
                image=file_url
            )
            created_images.append(img_obj)

        response_serializer = DestinationImageSerializer(created_images, many=True)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
@parser_classes([MultiPartParser, FormParser])
def destination_image_detail(request, pk):
    try:
        image = DestinationImage.objects.get(pk=pk)
    except DestinationImage.DoesNotExist:
        return Response({'detail': 'Image not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = DestinationImageSerializer(image)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = DestinationImageSerializer(image, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        # Clean up file on disk when database record is deleted
        if image.image.path.startswith('/media/'):
            relative_disk_path = image.image.path.replace('/media/', '', 1)
            if default_storage.exists(relative_disk_path):
                default_storage.delete(relative_disk_path)

        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
# ==========================================
# Destination Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def destination_list_create(request):
    if request.method == 'GET':
        destinations = Destination.objects.all()
        serializer = DestinationReadSerializer(destinations, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = DestinationWriteSerializer(data=request.data)
        if serializer.is_valid():
            destination = serializer.save()
            read_serializer = DestinationReadSerializer(destination)
            return Response(read_serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def destination_detail(request, pk):
    try:
        destination = Destination.objects.get(pk=pk)
    except Destination.DoesNotExist:
        return Response({'detail': 'Destination not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = DestinationReadSerializer(destination)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = DestinationWriteSerializer(destination, data=request.data)
        if serializer.is_valid():
            updated_destination = serializer.save()
            read_serializer = DestinationReadSerializer(updated_destination)
            return Response(read_serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        destination.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Category Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def category_list_create(request):
    if request.method == 'GET':
        categories = Category.objects.all()
        serializer = CategorySerializer(categories, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = CategorySerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def category_detail(request, pk):
    try:
        category = Category.objects.get(pk=pk)
    except Category.DoesNotExist:
        return Response({'detail': 'Category not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = CategorySerializer(category)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = CategorySerializer(category, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        category.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Season Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def season_list_create(request):
    if request.method == 'GET':
        seasons = Season.objects.all()
        serializer = SeasonSerializer(seasons, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = SeasonSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def season_detail(request, pk):
    try:
        season = Season.objects.get(pk=pk)
    except Season.DoesNotExist:
        return Response({'detail': 'Season not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = SeasonSerializer(season)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = SeasonSerializer(season, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        season.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)



# ==========================================
# Event Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def event_list_create(request):
    if request.method == 'GET':
        events = Event.objects.all()
        serializer = EventDetailSerializer(events, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = EventSerializer(data=request.data)
        if serializer.is_valid():
            event = serializer.save()
            detail_serializer = EventDetailSerializer(event)
            return Response(detail_serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def event_detail(request, pk):
    try:
        event = Event.objects.get(pk=pk)
    except Event.DoesNotExist:
        return Response({'detail': 'Event not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = EventDetailSerializer(event)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = EventSerializer(event, data=request.data)
        if serializer.is_valid():
            updated_event = serializer.save()
            detail_serializer = EventDetailSerializer(updated_event)
            return Response(detail_serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        event.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Destination Tag Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def destination_tag_list_create(request):
    if request.method == 'GET':
        tags = DestinationTag.objects.all()
        serializer = DestinationTagSerializer(tags, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = DestinationTagSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def destination_tag_detail(request, pk):
    try:
        tag = DestinationTag.objects.get(pk=pk)
    except DestinationTag.DoesNotExist:
        return Response({'detail': 'Tag not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = DestinationTagSerializer(tag)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = DestinationTagSerializer(tag, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        tag.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Destination Occurrence Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def destination_occurrence_list_create(request):
    if request.method == 'GET':
        occurrences = DestinationOccurrence.objects.all()
        serializer = DestinationOccurrenceSerializer(occurrences, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = DestinationOccurrenceSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def destination_occurrence_detail(request, pk):
    try:
        occurrence = DestinationOccurrence.objects.get(pk=pk)
    except DestinationOccurrence.DoesNotExist:
        return Response({'detail': 'Occurrence not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = DestinationOccurrenceSerializer(occurrence)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = DestinationOccurrenceSerializer(occurrence, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        occurrence.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)