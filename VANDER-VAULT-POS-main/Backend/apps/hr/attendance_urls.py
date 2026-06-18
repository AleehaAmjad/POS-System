from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .attendance_api import AttendanceLogViewSet
from .attendance_compat_views import (
    AttendanceLogDetailCompat,
    AttendanceLogListCreateCompat,
    BulkAttendanceUploadView,
    CorrectionApprovalCompat,
    CorrectionRequestList,
    CorrectionRequestDetailCompat,
    LeaveApprovalCompat,
    LeaveBalanceList,
    LeaveRequestCompatList,
    LeaveRequestDetailCompat,
    LeaveTypeCompatList,
    LeaveTypeDetailCompat,
    MyAttendanceView,
    MyCorrectionsView,
    MyLeavesView,
    MyPayslipsView,
)

router = DefaultRouter()
router.register(r'logs-legacy', AttendanceLogViewSet, basename='attendance-log-legacy')

urlpatterns = [
    path('logs/', AttendanceLogListCreateCompat.as_view(), name='attendance-log-list'),
    path('logs/<int:pk>/', AttendanceLogDetailCompat.as_view(), name='attendance-log-detail'),
    path('bulk-upload/', BulkAttendanceUploadView.as_view(), name='attendance-bulk'),
    path('leave-types/', LeaveTypeCompatList.as_view(), name='leave-type-list'),
    path('leave-types/<int:pk>/', LeaveTypeDetailCompat.as_view(), name='leave-type-detail'),
    path('leave-requests/', LeaveRequestCompatList.as_view(), name='leave-request-list'),
    path('leave-requests/<int:pk>/', LeaveRequestDetailCompat.as_view(), name='leave-request-detail'),
    path('leave-requests/<int:pk>/action/', LeaveApprovalCompat.as_view(), name='leave-request-action'),
    path('leave-balances/', LeaveBalanceList.as_view(), name='leave-balance-list'),
    path('correction-requests/', CorrectionRequestList.as_view(), name='correction-list'),
    path('correction-requests/<int:pk>/', CorrectionRequestDetailCompat.as_view(), name='correction-detail'),
    path('correction-requests/<int:pk>/action/', CorrectionApprovalCompat.as_view(), name='correction-action'),
    path('my-attendance/', MyAttendanceView.as_view(), name='my-attendance'),
    path('my-leaves/', MyLeavesView.as_view(), name='my-leaves'),
    path('my-corrections/', MyCorrectionsView.as_view(), name='my-corrections'),
    path('', include(router.urls)),
]
