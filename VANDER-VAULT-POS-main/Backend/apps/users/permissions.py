from rest_framework import permissions
from .models import User


def _elevated(user):
    return user.is_authenticated and user.role in (
        User.ROLE_OWNER,
        User.ROLE_SUPER_ADMIN,
        User.ROLE_MANAGER,
        User.ROLE_ADMIN,
    )


def _can_manage_accounts(user):
    return user.is_authenticated and user.role in (
        User.ROLE_OWNER,
        User.ROLE_SUPER_ADMIN,
        User.ROLE_MANAGER,
    )


class IsElevatedStoreMember(permissions.BasePermission):
    """Owner / super_admin / manager / legacy admin."""

    def has_permission(self, request, view):
        return _elevated(request.user)


class CanManageStoreUsers(permissions.BasePermission):
    """Create or list employee accounts for the store."""

    def has_permission(self, request, view):
        return _can_manage_accounts(request.user)
