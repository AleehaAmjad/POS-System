"""v1 product tax mapping API backed by inventory products."""

from rest_framework import permissions, viewsets
from rest_framework.response import Response

from apps.inventory.models import Product
from apps.rbac.permissions import RbacPermission
from core.mixins import ModuleRbacMixin, StoreScopedViewSetMixin


class ProductTaxMappingViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ViewSet):
    rbac_view_codename = 'tax.view'
    rbac_manage_codename = 'tax.manage'

    def list(self, request):
        rows = []
        for p in Product.all_objects.filter(store=request.user.store).select_related('category').order_by('name'):
            rows.append(
                {
                    'id': p.id,
                    'product_code': p.sku,
                    'product_name': p.name,
                    'category': p.category.name if p.category_id else '',
                    'gst_rate': float(p.gst_rate or 18),
                    'sales_tax_rate': float(p.sales_tax_rate or 0),
                    'status': 'active',
                }
            )
        return Response({'results': rows, 'count': len(rows)})

    def create(self, request):
        return self._upsert(request, pk=None)

    def partial_update(self, request, pk=None):
        return self._upsert(request, pk=pk)

    def _upsert(self, request, pk):
        data = request.data
        store = request.user.store
        if pk:
            product = Product.all_objects.filter(pk=pk, store=store).first()
            if not product:
                return Response({'detail': 'Not found.'}, status=404)
        else:
            sku = data.get('product_code') or data.get('sku')
            product = Product.all_objects.filter(store=store, sku=sku).first()
            if not product:
                return Response({'detail': 'Product not found for mapping.'}, status=400)
        if 'gst_rate' in data:
            product.gst_rate = data['gst_rate']
        if 'sales_tax_rate' in data:
            product.sales_tax_rate = data['sales_tax_rate']
        product.save(update_fields=['gst_rate', 'sales_tax_rate', 'updated_at'])
        return Response(
            {
                'id': product.id,
                'product_code': product.sku,
                'product_name': product.name,
                'gst_rate': float(product.gst_rate or 0),
                'sales_tax_rate': float(product.sales_tax_rate or 0),
                'status': 'active',
            }
        )
