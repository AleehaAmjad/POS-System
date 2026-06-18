"""Map POS sales to VendorVault tax v1 transaction list shape."""

from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.rbac.permissions import RbacPermission
from apps.sales.models import Sale
from core.mixins import OrmTenantContextMixin


class SalesTransactionCompatList(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'tax.view'

    def get(self, request):
        qs = Sale.objects.filter(store=request.user.store, status='completed').order_by('-created_at')[:2000]
        rows = []
        for sale in qs:
            taxable = sale.subtotal_amount or sale.total_amount
            rows.append(
                {
                    'id': sale.id,
                    'created_at': sale.created_at.isoformat() if sale.created_at else None,
                    'grand_total': str(sale.total_amount),
                    'taxable_total': str(taxable),
                    'tax_total': str(sale.tax_amount or 0),
                    'status': 'posted',
                }
            )
        return Response({'count': len(rows), 'results': rows})
