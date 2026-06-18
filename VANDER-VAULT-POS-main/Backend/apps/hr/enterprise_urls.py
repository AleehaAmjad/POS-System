"""Extended HR API routes (enterprise HR/Tax UI compatibility)."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .enterprise_views import (
    BranchViewSet,
    DepartmentViewSet,
    DesignationViewSet,
    HRDashboardView,
    HRAuditLogListView,
    LeaveRequestViewSet,
    LeaveTypeViewSet,
    OvertimeSettingsView,
    SalaryStructureViewSet,
    ShiftAssignmentListCreate,
    ShiftViewSet,
)
from .report_views import HRReportDownloadView, HRReportGenerateView, HRReportListView

router = DefaultRouter()
router.register(r'branches', BranchViewSet, basename='hr-branch')
router.register(r'departments', DepartmentViewSet, basename='hr-department')
router.register(r'designations', DesignationViewSet, basename='hr-designation')
router.register(r'salary-structures', SalaryStructureViewSet, basename='hr-salary-structure')
router.register(r'leave-types', LeaveTypeViewSet, basename='hr-leave-type')
router.register(r'leave-requests', LeaveRequestViewSet, basename='hr-leave-request')
router.register(r'shifts', ShiftViewSet, basename='hr-shift')

urlpatterns = [
    path('dashboard/stats/', HRDashboardView.as_view(), name='hr-dashboard'),
    path('shift-assignments/', ShiftAssignmentListCreate.as_view(), name='hr-shift-assign'),
    path('overtime-settings/', OvertimeSettingsView.as_view(), name='hr-overtime-settings'),
    path('audit-logs/', HRAuditLogListView.as_view(), name='hr-audit-logs'),
    path('reports/', HRReportListView.as_view(), name='hr-report-list'),
    path('reports/generate/', HRReportGenerateView.as_view(), name='hr-report-generate'),
    path('reports/<int:pk>/download/', HRReportDownloadView.as_view(), name='hr-report-download'),
    path('', include(router.urls)),
]
