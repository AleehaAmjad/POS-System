from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.rbac.permissions import RbacPermission
from core.mixins import ModuleRbacMixin, OrmTenantContextMixin, StoreScopedViewSetMixin

from .models import BillOfMaterials, ProductionOrder
from .serializers import (
    BillOfMaterialsSerializer,
    ProductionOrderSerializer,
    complete_production_order,
    start_production_order,
)
from .services import build_wip_summary


class BillOfMaterialsViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = BillOfMaterials.all_objects.prefetch_related('lines').all()
    serializer_class = BillOfMaterialsSerializer
    rbac_view_codename = 'manufacturing.view'
    rbac_manage_codename = 'manufacturing.manage'


class ProductionOrderViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = ProductionOrder.all_objects.select_related('bom').all()
    serializer_class = ProductionOrderSerializer
    rbac_view_codename = 'manufacturing.view'
    rbac_manage_codename = 'manufacturing.manage'

    @action(detail=True, methods=['post'], url_path='start')
    def start(self, request, pk=None):
        order = self.get_object()
        try:
            start_production_order(order)
        except ValidationError as exc:
            return Response(exc.detail, status=status.HTTP_400_BAD_REQUEST)
        order.refresh_from_db()
        return Response(ProductionOrderSerializer(order).data)

    @action(detail=True, methods=['post'], url_path='complete')
    def complete(self, request, pk=None):
        order = self.get_object()
        if order.status == ProductionOrder.STATUS_COMPLETED:
            return Response(ProductionOrderSerializer(order).data)
        try:
            complete_production_order(order)
        except ValidationError as exc:
            return Response(exc.detail, status=status.HTTP_400_BAD_REQUEST)
        order.refresh_from_db()
        return Response(ProductionOrderSerializer(order).data)


class WipSummaryView(OrmTenantContextMixin, APIView):
    permission_classes = (IsAuthenticated, RbacPermission)
    rbac_permission = 'manufacturing.view'

    def get(self, request):
        store = request.user.store
        return Response(build_wip_summary(store.id))
