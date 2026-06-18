from django.urls import path

from .views import EffectivePermissionsView, PermissionCatalogView, StoreRoleListView

urlpatterns = [
    path('permissions/', PermissionCatalogView.as_view(), name='rbac-permissions-catalog'),
    path('roles/', StoreRoleListView.as_view(), name='rbac-store-roles'),
    path('me/effective/', EffectivePermissionsView.as_view(), name='rbac-effective'),
]
