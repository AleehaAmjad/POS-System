from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.hr.attendance_compat_views import MyPayslipsView

from .compat_views import (
    PayrollActionCompat,
    PayrollDraftView,
    PayrollRecalculateCompat,
    PayrollRunCreateCompat,
    PayslipDownloadView,
    PayslipListCompat,
)
from .views import PayrollRunViewSet

router = DefaultRouter()
router.register(r'runs', PayrollRunViewSet, basename='payroll-runs')

urlpatterns = [
    path('draft/', PayrollDraftView.as_view(), name='payroll-draft'),
    path('runs/create/', PayrollRunCreateCompat.as_view(), name='payroll-create-compat'),
    path('runs/<int:pk>/submit/', PayrollActionCompat.as_view(), {'action': 'submit'}, name='payroll-submit-compat'),
    path('runs/<int:pk>/approve/', PayrollActionCompat.as_view(), {'action': 'approve'}, name='payroll-approve-compat'),
    path('runs/<int:pk>/mark-paid/', PayrollActionCompat.as_view(), {'action': 'mark-paid'}, name='payroll-paid-compat'),
    path('runs/<int:pk>/recalculate/', PayrollRecalculateCompat.as_view(), name='payroll-recalc-compat'),
    path('payslips/', PayslipListCompat.as_view(), name='payroll-payslips-compat'),
    path('payslips/<int:pk>/download/', PayslipDownloadView.as_view(), name='payroll-payslip-download'),
    path('my-payslips/', MyPayslipsView.as_view(), name='payroll-my-payslips'),
    path('', include(router.urls)),
]
