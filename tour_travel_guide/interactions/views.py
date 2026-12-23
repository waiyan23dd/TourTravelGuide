
from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from common.permissions import IsAuthenticatedOrReadOnly

from .models import Review, HotelRating, Favorite

from .serializers import (
    ReviewReadSerializer,
    ReviewWriteSerializer,
    HotelRatingReadSerializer,
    HotelRatingWriteSerializer,
    FavoriteReadSerializer,
    FavoriteWriteSerializer,
)


# ==========================================
# REVIEW VIEWS
# ==========================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def review_list_create(request):

    if request.method == "GET":
        reviews = Review.objects.select_related(
            "user", "destination"
        ).order_by("-id")

        destination_id = request.query_params.get("destination")

        if destination_id:
            reviews = reviews.filter(
                destination_id=destination_id
            )

        serializer = ReviewReadSerializer(
            reviews,
            many=True
        )
        return Response(serializer.data)

    serializer = ReviewWriteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    review = serializer.save(user=request.user)

    return Response(
        ReviewReadSerializer(review).data,
        status=status.HTTP_201_CREATED
    )


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def review_detail(request, pk):

    if request.method == "GET":
        review = get_object_or_404(Review, pk=pk)

        return Response(
            ReviewReadSerializer(review).data
        )

    # Only owner can modify or delete
    review = get_object_or_404(
        Review.objects.filter(user=request.user),
        pk=pk
    )

    if request.method == "PUT":
        serializer = ReviewWriteSerializer(
            review,
            data=request.data
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            ReviewReadSerializer(review).data
        )

    review.delete()
    return Response(
        status=status.HTTP_204_NO_CONTENT
    )


# ==========================================
# HOTEL RATING VIEWS
# ==========================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def hotel_rating_list_create(request):

    if request.method == "GET":
        ratings = HotelRating.objects.select_related(
            "user", "hotel"
        ).order_by("-id")

        hotel_id = request.query_params.get("hotel")
        user_id = request.query_params.get("user")

        if hotel_id:
            ratings = ratings.filter(hotel_id=hotel_id)

        if user_id:
            ratings = ratings.filter(user_id=user_id)

        serializer = HotelRatingReadSerializer(
            ratings,
            many=True
        )
        return Response(serializer.data)

    serializer = HotelRatingWriteSerializer(
        data=request.data
    )
    serializer.is_valid(raise_exception=True)

    rating = serializer.save(user=request.user)

    return Response(
        HotelRatingReadSerializer(rating).data,
        status=status.HTTP_201_CREATED
    )


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def hotel_rating_detail(request, pk):

    if request.method == "GET":
        rating = get_object_or_404(
            HotelRating,
            pk=pk
        )

        return Response(
            HotelRatingReadSerializer(rating).data
        )

    # Only rating owner can modify or delete
    rating = get_object_or_404(
        HotelRating.objects.filter(user=request.user),
        pk=pk
    )

    if request.method == "PUT":
        serializer = HotelRatingWriteSerializer(
            rating,
            data=request.data
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            HotelRatingReadSerializer(rating).data
        )

    rating.delete()
    return Response(
        status=status.HTTP_204_NO_CONTENT
    )


# ==========================================
# FAVORITE VIEWS
# ==========================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def favorite_list_create(request):

    if request.method == "GET":

        # Only return current user's favorites
        favorites = Favorite.objects.filter(
            user=request.user
        ).select_related(
            "user", "destination"
        ).order_by("-id")

        destination_id = request.query_params.get(
            "destination"
        )

        if destination_id:
            favorites = favorites.filter(
                destination_id=destination_id
            )

        serializer = FavoriteReadSerializer(
            favorites,
            many=True
        )
        return Response(serializer.data)

    serializer = FavoriteWriteSerializer(
        data=request.data
    )
    serializer.is_valid(raise_exception=True)

    favorite = serializer.save(user=request.user)

    return Response(
        FavoriteReadSerializer(favorite).data,
        status=status.HTTP_201_CREATED
    )


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def favorite_detail(request, pk):

    # Only retrieve current user's favorites
    favorite = get_object_or_404(
        Favorite.objects.filter(user=request.user),
        pk=pk
    )

    if request.method == "GET":
        return Response(
            FavoriteReadSerializer(favorite).data
        )

    if request.method == "PUT":
        serializer = FavoriteWriteSerializer(
            favorite,
            data=request.data
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            FavoriteReadSerializer(favorite).data
        )

    favorite.delete()
    return Response(
        status=status.HTTP_204_NO_CONTENT
    )
