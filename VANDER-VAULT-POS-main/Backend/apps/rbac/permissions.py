from rest_framework.permissions import BasePermission

from .services import user_has_codename


class RbacPermission(BasePermission):
    """
    Resolves codename from view.get_rbac_permission() if present, else view.rbac_permission.
    Owner / super_admin always pass (see services.user_has_codename).
    """

    def has_permission(self, request, view):
        if hasattr(view, 'get_rbac_permission'):
            code = view.get_rbac_permission()
        else:
            code = getattr(view, 'rbac_permission', None)
        if not code:
            return True
        return user_has_codename(request.user, code)


class UsersListRbacPermission(BasePermission):
    """List store users if the caller can view or manage users (manage implies listing for admin UI)."""

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return user_has_codename(request.user, 'users.view') or user_has_codename(
            request.user, 'users.manage'
        )
