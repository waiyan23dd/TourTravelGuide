
from rest_framework.permissions import (
    BasePermission,
    SAFE_METHODS,
)

class IsAdminOrReadOnly(BasePermission):
    """
    Public users can read data.
    Only authenticated staff can modify data.
    """

    def has_permission(self, request, view):

        # GET, HEAD, OPTIONS are public
        if request.method in SAFE_METHODS:
            return True

        # POST, PUT, PATCH, DELETE require staff
        return (
            request.user.is_authenticated
            and request.user.is_staff
        )

class IsAuthenticatedOrReadOnly(BasePermission):

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        return request.user.is_authenticated

class IsOwner(BasePermission):
    """
    Only the owner can access a private object.
    """

    def has_object_permission(self, request, view, obj):
        return (
            request.user.is_authenticated
            and obj.user_id == request.user.id
        )
