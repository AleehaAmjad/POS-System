from django.conf import settings
from django.db import models
from rest_framework import permissions

from apps.rbac.permissions import RbacPermission

from .tenant_context import get_current_store_id, reset_current_store_id, set_current_store_id


class TenantScopedManager(models.Manager):
    """
    Default manager: only rows for the active request store.
    Use Model.all_objects for admin/unscoped queries (cross-tenant ops only for platform tasks).
    """

    def get_queryset(self):
        qs = super().get_queryset()
        sid = get_current_store_id()
        if sid is None:
            if getattr(settings, 'TENANCY_STRICT_ORM', True):
                return qs.none()
            return qs
        return qs.filter(store_id=sid)


class TenantModel(models.Model):
    """Tenant-owned row; always scoped by store_id (ORM + explicit viewset filters)."""

    store = models.ForeignKey('users.Store', on_delete=models.CASCADE, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = TenantScopedManager()
    all_objects = models.Manager()

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        sid = get_current_store_id()
        if sid is not None and not self.store_id:
            self.store_id = sid
        super().save(*args, **kwargs)


class OrmTenantContextMixin:
    """
    Binds the JWT-authenticated user's store to the ORM tenant contextvar for this request.

    TenantContextMiddleware runs before DRF sets request.user, so get_current_store_id() is
    normally None during view/serializer work. TenantScopedManager would then return .none().
    """

    _orm_tenant_token = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self._orm_tenant_token = None
        user = request.user
        if user.is_authenticated and getattr(user, 'store_id', None):
            self._orm_tenant_token = set_current_store_id(user.store_id)

    def finalize_response(self, request, response, *args, **kwargs):
        if getattr(self, '_orm_tenant_token', None) is not None:
            reset_current_store_id(self._orm_tenant_token)
            self._orm_tenant_token = None
        return super().finalize_response(request, response, *args, **kwargs)


class StoreScopedViewSetMixin(OrmTenantContextMixin):
    """
    Filter by authenticated user's store; assign store on create.
    Never read store_id from the request body for authorization.
    """

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not user.is_authenticated:
            return qs.none()
        store_id = getattr(user, 'store_id', None)
        if not store_id:
            return qs.none()
        return qs.filter(store_id=store_id)

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)


class ModuleRbacMixin:
    """
    Attach to ModelViewSet: read actions use rbac_view_codename, writes use rbac_manage_codename.
    """

    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_view_codename = 'inventory.view'
    rbac_manage_codename = 'inventory.manage'
    rbac_read_actions = frozenset({'list', 'retrieve'})

    def get_rbac_permission(self):
        act = getattr(self, 'action', None) or ''
        if act in self.rbac_read_actions:
            return self.rbac_view_codename
        return self.rbac_manage_codename
