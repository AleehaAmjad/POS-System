from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.rbac.permissions import RbacPermission
from core.mixins import OrmTenantContextMixin, StoreScopedViewSetMixin

from .overview import build_tax_overview


class TaxOverviewView(OrmTenantContextMixin, APIView):
    """Aggregates sales tax, payroll withholdings, and related tax UI rows for the store."""

    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'tax.view'

    def get(self, request):
        store = request.user.store
        now = timezone.now()
        year = int(request.query_params.get('year', now.year))
        payload = build_tax_overview(store, year)
        return Response(payload)


from rest_framework import viewsets
from .models import TaxRate
from .serializers import TaxRateSerializer

class TaxRateViewSet(StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = TaxRate.all_objects.all()
    serializer_class = TaxRateSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    
    def get_rbac_permission(self):
        return 'tax.view' if self.request.method == 'GET' else 'tax.manage'

