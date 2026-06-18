from rest_framework import viewsets

from core.mixins import ModuleRbacMixin, StoreScopedViewSetMixin

from .models import Vendor, PurchaseOrder
from .serializers import VendorSerializer, PurchaseOrderSerializer


class VendorViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Vendor.all_objects.all()
    serializer_class = VendorSerializer
    rbac_view_codename = 'purchases.view'
    rbac_manage_codename = 'purchases.manage'


class PurchaseOrderViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = PurchaseOrder.all_objects.all().select_related('vendor')
    serializer_class = PurchaseOrderSerializer
    rbac_view_codename = 'purchases.view'
    rbac_manage_codename = 'purchases.manage'
