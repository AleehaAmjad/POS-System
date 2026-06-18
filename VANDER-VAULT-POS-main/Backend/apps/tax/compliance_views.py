"""Tax compliance REST endpoints (HR/Tax frontend contract, store-scoped)."""

from calendar import month_name
from decimal import Decimal

from django.db.models import Sum
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.rbac.permissions import RbacPermission
from core.mixins import OrmTenantContextMixin

from .models import FBRTaxSlab, TaxAlert, TaxAuditLog, TaxConfiguration, TaxFiling
from .overview import build_tax_overview
from .serializers import (
    FBRTaxSlabSerializer,
    TaxAlertSerializer,
    TaxAuditLogSerializer,
    TaxConfigurationSerializer,
    TaxFilingSerializer,
)


class TaxDashboardView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'tax.view'

    def get(self, request):
        store = request.user.store
        today = timezone.now().date()
        year = today.year
        overview = build_tax_overview(store, year)
        month_key = month_name[today.month]
        month_block = overview.get('monthly', {}).get(month_key, {})
        collected = Decimal(str(month_block.get('totalTax', 0)))
        pending = TaxFiling.objects.filter(store=store, status=TaxFiling.Status.PENDING).count()
        tax_due = (
            TaxFiling.objects.filter(store=store, status=TaxFiling.Status.PENDING).aggregate(
                t=Sum('total_amount')
            )['t']
            or Decimal('0')
        )
        ytd = Decimal(str(overview.get('annual', {}).get('totalTaxCollected', 0)))
        alerts = TaxAlert.objects.filter(store=store, is_resolved=False).count()
        compliance = 'Compliant' if pending == 0 else 'Non-Compliant'
        return Response(
            {
                'tax_collected_this_month': float(collected),
                'tax_due': float(tax_due),
                'pending_filings': pending,
                'ytd_total': float(ytd),
                'active_alerts': alerts,
                'compliance_status': compliance,
            }
        )


class MonthlyTaxReportView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'tax.view'

    def get(self, request):
        month = request.query_params.get('month')
        year = request.query_params.get('year')
        if not month or not year:
            return Response({'error': 'month and year are required'}, status=status.HTTP_400_BAD_REQUEST)
        store = request.user.store
        mi, yi = int(month), int(year)
        overview = build_tax_overview(store, yi)
        month_label = month_name[mi] if 1 <= mi <= 12 else ''
        payroll_rows = [r for r in overview.get('payrollRecords', []) if r.get('month') == month_label]
        income_tax = sum(r.get('incomeTax', 0) for r in payroll_rows)
        eobi = sum(r.get('eobi', 0) for r in payroll_rows)
        sales_row = next((r for r in overview.get('salesTaxRecords', []) if r.get('monthNumber') == mi), None)
        sales_tax = sales_row.get('totalTaxCollected', 0) if sales_row else 0
        annual_trend = []
        for m in range(1, 13):
            key = month_name[m]
            block = overview.get('monthly', {}).get(key, {})
            annual_trend.append(
                {
                    'month': m,
                    'year': yi,
                    'income_tax': block.get('payrollTax', 0),
                    'eobi': block.get('eobi', 0),
                    'sales_tax': block.get('salesTax', 0),
                }
            )
        return Response(
            {
                'month': mi,
                'year': yi,
                'income_tax': income_tax,
                'eobi': eobi,
                'sales_tax': sales_tax,
                'total_tax': income_tax + eobi + sales_tax,
                'employee_count': len(payroll_rows),
                'annual_trend': annual_trend,
            }
        )


class ComplianceHistoryView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'tax.view'

    def get(self, request):
        year = int(request.query_params.get('year', timezone.now().year))
        overview = build_tax_overview(request.user.store, year)
        return Response(overview.get('complianceHistory', []))


class FBRTaxSlabListCreate(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = FBRTaxSlabSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'tax.manage'

    def get_queryset(self):
        return FBRTaxSlab.all_objects.filter(store=self.request.user.store).order_by('income_from')

    def get_rbac_permission(self):
        if self.request.method == 'GET':
            return 'tax.view'
        return 'tax.manage'

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)


class FBRTaxSlabDetail(OrmTenantContextMixin, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FBRTaxSlabSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        return FBRTaxSlab.all_objects.filter(store=self.request.user.store)

    def get_rbac_permission(self):
        if self.request.method == 'GET':
            return 'tax.view'
        return 'tax.manage'


class TaxConfigListCreate(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = TaxConfigurationSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        qs = TaxConfiguration.all_objects.filter(store=self.request.user.store)
        fy = self.request.query_params.get('fiscal_year')
        if fy:
            qs = qs.filter(fiscal_year=fy)
        return qs.order_by('config_key')

    def get_rbac_permission(self):
        return 'tax.view' if self.request.method == 'GET' else 'tax.manage'

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store, updated_by=self.request.user)


class TaxConfigDetail(OrmTenantContextMixin, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TaxConfigurationSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        return TaxConfiguration.all_objects.filter(store=self.request.user.store)

    def get_rbac_permission(self):
        return 'tax.view' if self.request.method == 'GET' else 'tax.manage'


class TaxConfigBulkUpsert(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'tax.manage'

    def post(self, request):
        fiscal_year = request.data.get('fiscal_year')
        entries = request.data.get('entries') or []
        if not fiscal_year:
            return Response({'detail': 'fiscal_year required'}, status=status.HTTP_400_BAD_REQUEST)
        store = request.user.store
        for entry in entries:
            key = entry.get('config_key')
            if not key:
                continue
            TaxConfiguration.all_objects.update_or_create(
                store=store,
                config_key=key,
                fiscal_year=fiscal_year,
                defaults={
                    'config_value': entry.get('config_value', ''),
                    'description': entry.get('description', ''),
                    'tax_type': entry.get('tax_type', ''),
                    'is_active': entry.get('is_active', True),
                    'updated_by': request.user,
                },
            )
        return Response({'status': 'ok', 'count': len(entries)})


class TaxFilingListCreate(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = TaxFilingSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        return TaxFiling.all_objects.filter(store=self.request.user.store).order_by('-period_year', '-period_month')

    def get_rbac_permission(self):
        return 'tax.view' if self.request.method == 'GET' else 'tax.manage'

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)


class TaxFilingDetail(OrmTenantContextMixin, generics.RetrieveUpdateAPIView):
    serializer_class = TaxFilingSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        return TaxFiling.all_objects.filter(store=self.request.user.store)

    def get_rbac_permission(self):
        return 'tax.view' if self.request.method == 'GET' else 'tax.manage'


class TaxAlertListCreate(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = TaxAlertSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        return TaxAlert.all_objects.filter(store=self.request.user.store).order_by('-created_at')

    def get_rbac_permission(self):
        return 'tax.view' if self.request.method == 'GET' else 'tax.manage'

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)


class TaxAlertDetail(OrmTenantContextMixin, generics.RetrieveUpdateAPIView):
    serializer_class = TaxAlertSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        return TaxAlert.all_objects.filter(store=self.request.user.store)

    def get_rbac_permission(self):
        return 'tax.view' if self.request.method == 'GET' else 'tax.manage'


class TaxAuditLogList(OrmTenantContextMixin, generics.ListAPIView):
    serializer_class = TaxAuditLogSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'tax.view'

    def get_queryset(self):
        return TaxAuditLog.all_objects.filter(store=self.request.user.store).select_related('user')[:500]
