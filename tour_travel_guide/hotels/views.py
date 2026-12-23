from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from django.core.files.storage import default_storage
import os
from rest_framework.decorators import permission_classes
from common.permissions import IsAdminOrReadOnly
from .models import (
    RoomType,
    Hotel,
    HotelAvailableRoom,
    HotelImage,
    ContactInfo,
)
from .serializers import (
    RoomTypeSerializer,
    HotelReadSerializer,
    HotelWriteSerializer,
    HotelAvailableRoomSerializer,
    HotelAvailableRoomDetailSerializer,
    HotelImageSerializer,
    MultiHotelImageUploadSerializer,
    ContactInfoSerializer,
)


# ==========================================
# Hotel Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def hotel_list_create(request):
    if request.method == 'GET':
        hotels = Hotel.objects.all()
        serializer = HotelReadSerializer(hotels, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = HotelWriteSerializer(data=request.data)
        if serializer.is_valid():
            hotel = serializer.save()
            read_serializer = HotelReadSerializer(hotel)
            return Response(read_serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def hotel_detail(request, pk):
    try:
        hotel = Hotel.objects.get(pk=pk)
    except Hotel.DoesNotExist:
        return Response({'detail': 'Hotel not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = HotelReadSerializer(hotel)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = HotelWriteSerializer(hotel, data=request.data)
        if serializer.is_valid():
            updated_hotel = serializer.save()
            read_serializer = HotelReadSerializer(updated_hotel)
            return Response(read_serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        hotel.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Room Type Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def room_type_list_create(request):
    if request.method == 'GET':
        room_types = RoomType.objects.all()
        serializer = RoomTypeSerializer(room_types, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        serializer = RoomTypeSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def room_type_detail(request, pk):
    try:
        room_type = RoomType.objects.get(pk=pk)
    except RoomType.DoesNotExist:
        return Response({'detail': 'Room type not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = RoomTypeSerializer(room_type)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = RoomTypeSerializer(room_type, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        room_type.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Hotel Available Room Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def hotel_available_room_list_create(request):
    if request.method == 'GET':
        hotel_id = request.query_params.get('hotel')

        rooms = HotelAvailableRoom.objects.all()

        if hotel_id:
            rooms = rooms.filter(hotel_id=hotel_id)

        serializer = HotelAvailableRoomDetailSerializer(
            rooms,
            many=True
        )

        return Response(serializer.data, status=status.HTTP_200_OK)
    elif request.method == 'POST':
        serializer = HotelAvailableRoomSerializer(data=request.data)
        if serializer.is_valid():
            room = serializer.save()
            detail_serializer = HotelAvailableRoomDetailSerializer(room)
            return Response(detail_serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def hotel_available_room_detail(request, pk):
    try:
        room = HotelAvailableRoom.objects.get(pk=pk)
    except HotelAvailableRoom.DoesNotExist:
        return Response({'detail': 'Available room record not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = HotelAvailableRoomDetailSerializer(room)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = HotelAvailableRoomSerializer(room, data=request.data)
        if serializer.is_valid():
            updated_room = serializer.save()
            detail_serializer = HotelAvailableRoomDetailSerializer(updated_room)
            return Response(detail_serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        room.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Hotel Image Views (with File Upload Support)
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
@parser_classes([MultiPartParser, FormParser])
def hotel_image_list_create(request):
    if request.method == 'GET':
        hotel_id = request.query_params.get('hotel')
        if hotel_id:
            images = HotelImage.objects.filter(hotel_id=hotel_id)
        else:
            images = HotelImage.objects.all()

        serializer = HotelImageSerializer(images, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        upload_serializer = MultiHotelImageUploadSerializer(data=request.data)
        if not upload_serializer.is_valid():
            return Response(upload_serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        hotel_id = upload_serializer.validated_data['hotel']
        try:
            hotel = Hotel.objects.get(pk=hotel_id)
        except Hotel.DoesNotExist:
            return Response({'detail': 'Hotel not found'}, status=status.HTTP_404_NOT_FOUND)

        uploaded_files = request.FILES.getlist('images')
        created_images = []

        for uploaded_file in uploaded_files:
            relative_path = os.path.join('hotels', f'hotel_{hotel.id}', uploaded_file.name)
            saved_path = default_storage.save(relative_path, uploaded_file)
            file_url = f"{saved_path}"

            img_obj = HotelImage.objects.create(
                hotel=hotel,
                image=file_url
            )
            created_images.append(img_obj)

        response_serializer = HotelImageSerializer(created_images, many=True)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
@parser_classes([MultiPartParser, FormParser])
def hotel_image_detail(request, pk):
    try:
        image = HotelImage.objects.get(pk=pk)
    except HotelImage.DoesNotExist:
        return Response({'detail': 'Image not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = HotelImageSerializer(image)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = HotelImageSerializer(image, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        if image.image.path.startswith('/media/'):
            relative_disk_path = image.image.path.replace('/media/', '', 1)
            if default_storage.exists(relative_disk_path):
                default_storage.delete(relative_disk_path)

        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Contact Info Views
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAdminOrReadOnly])
def contact_info_list_create(request):
    if request.method == 'GET':
        hotel_id = request.query_params.get('hotel')

        contacts = ContactInfo.objects.all()

        if hotel_id:
            contacts = contacts.filter(hotel_id=hotel_id)

        serializer = ContactInfoSerializer(contacts, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    elif request.method == 'POST':
        serializer = ContactInfoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAdminOrReadOnly])
def contact_info_detail(request, pk):
    try:
        contact = ContactInfo.objects.get(pk=pk)
    except ContactInfo.DoesNotExist:
        return Response({'detail': 'Contact info not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        serializer = ContactInfoSerializer(contact)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        serializer = ContactInfoSerializer(contact, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        contact.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)