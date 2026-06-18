from django.urls import path

from .compliance_views import (
    ComplianceHistoryView,
    FBRTaxSlabDetail,
    FBRTaxSlabListCreate,
    MonthlyTaxReportView,
    TaxAlertDetail,
    TaxAlertListCreate,
    TaxAuditLogList,
    TaxConfigBulkUpsert,
    TaxConfigListCreate,
    TaxConfigDetail,
    TaxDashboardView,
    TaxFilingDetail,
    TaxFilingListCreate,
)
from .views import TaxOverviewView

urlpatterns = [
    path('overview/', TaxOverviewView.as_view(), name='tax-overview'),
    path('dashboard/stats/', TaxDashboardView.as_view(), name='tax-dashboard'),
    path('monthly-report/', MonthlyTaxReportView.as_view(), name='tax-monthly-report'),
    path('compliance-history/', ComplianceHistoryView.as_view(), name='compliance-history'),
    path('slabs/', FBRTaxSlabListCreate.as_view(), name='tax-slab-list'),
    path('slabs/<int:pk>/', FBRTaxSlabDetail.as_view(), name='tax-slab-detail'),
    path('configuration/', TaxConfigListCreate.as_view(), name='tax-config-list'),
    path('configuration/<int:pk>/', TaxConfigDetail.as_view(), name='tax-config-detail'),
    path('configuration/bulk-save/', TaxConfigBulkUpsert.as_view(), name='tax-config-bulk'),
    path('filings/', TaxFilingListCreate.as_view(), name='tax-filing-list'),
    path('filings/<int:pk>/', TaxFilingDetail.as_view(), name='tax-filing-detail'),
    path('alerts/', TaxAlertListCreate.as_view(), name='tax-alert-list'),
    path('alerts/<int:pk>/', TaxAlertDetail.as_view(), name='tax-alert-detail'),
    path('audit-logs/', TaxAuditLogList.as_view(), name='tax-audit-logs'),
]
