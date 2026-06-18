from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Permission, Role
from .permissions import RbacPermission
from .serializers import PermissionSerializer, RoleSerializer


class PermissionCatalogView(generics.ListAPIView):
    """All permission codenames (global catalog)."""

    queryset = Permission.objects.all()
    serializer_class = PermissionSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'users.view'


class StoreRoleListView(generics.ListAPIView):
    serializer_class = RoleSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'users.view'

    def get_queryset(self):
        return Role.objects.filter(store=self.request.user.store).order_by('slug')


class EffectivePermissionsView(APIView):
    """Current user's effective permission codenames."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        from apps.users.models import User

        from .models import RolePermission, UserPermission
        from .services import ensure_permissions

        ensure_permissions()
        user = request.user
        codes = set()
        if user.role in (User.ROLE_OWNER, User.ROLE_SUPER_ADMIN):
            codes.update(Permission.objects.values_list('codename', flat=True))
        else:
            if user.primary_role_id:
                codes.update(
                    RolePermission.objects.filter(role_id=user.primary_role_id).values_list(
                        'permission__codename', flat=True
                    )
                )
            codes.update(
                UserPermission.objects.filter(user=user).values_list('permission__codename', flat=True)
            )
        return Response(sorted(codes))
