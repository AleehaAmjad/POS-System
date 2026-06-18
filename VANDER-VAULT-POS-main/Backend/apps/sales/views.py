from decimal import Decimal
from django.http import HttpResponse
from django.template.loader import render_to_string
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.mixins import ModuleRbacMixin, StoreScopedViewSetMixin

from .models import Sale, HeldOrder, SaleItem
from .serializers import SaleSerializer, HeldOrderSerializer, SaleReceiptSerializer


class SaleViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Sale.all_objects.all().prefetch_related('items__product')
    serializer_class = SaleSerializer
    filterset_fields = ['status', 'payment_method']
    rbac_view_codename = 'sales.view'
    rbac_manage_codename = 'sales.create'
    rbac_read_actions = frozenset({'list', 'retrieve', 'receipt'})

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return SaleReceiptSerializer
        return SaleSerializer

    @action(detail=True, methods=['get'], url_path='receipt')
    def receipt(self, request, pk=None):
        sale = self.get_object()
        store = sale.store
        lines = []
        for item in sale.items.select_related('product').all():
            line_total = Decimal(item.quantity) * Decimal(item.price_at_sale)
            lines.append(
                {
                    'name': item.product.name,
                    'quantity': item.quantity,
                    'price': item.price_at_sale,
                    'line_total': line_total,
                }
            )
        ctx = {
            'sale': sale,
            'store': store,
            'lines': lines,
            'subtotal': sale.subtotal_amount,
            'tax': sale.tax_amount,
            'total': sale.total_amount,
        }
        html = render_to_string('sales/receipt.html', ctx, request=request)
        return HttpResponse(html)


class HeldOrderViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = HeldOrder.all_objects.all()
    serializer_class = HeldOrderSerializer
    rbac_view_codename = 'sales.view'
    rbac_manage_codename = 'sales.create'

    def get_queryset(self):
        return super().get_queryset().filter(status='HELD')
