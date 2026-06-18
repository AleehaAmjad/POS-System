from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.rbac.permissions import RbacPermission
from core.mixins import ModuleRbacMixin, OrmTenantContextMixin, StoreScopedViewSetMixin

from .models import AttendanceRecord, LeaveRequest
from .serializers import AttendanceRecordSerializer


class AttendanceLogViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = AttendanceRecord.all_objects.all().select_related('employee')
    serializer_class = AttendanceRecordSerializer
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        data = response.data
        rows = data.get('results', data) if isinstance(data, dict) else data
        mapped = []
        for row in rows:
            mapped.append(
                {
                    'id': row['id'],
                    'employee': row['employee'],
                    'employee_name': row.get('employee_name'),
                    'emp_code': row.get('employee'),
                    'date': row.get('work_date'),
                    'check_in': row.get('check_in'),
                    'check_out': row.get('check_out'),
                    'is_present': row.get('status') == 'present',
                    'is_late': False,
                    'overtime_hours': float(row.get('hours_worked') or 0),
                    'source': 'manual',
                    'notes': row.get('status', ''),
                }
            )
        if isinstance(data, dict):
            data['results'] = mapped
            return Response(data)
        return Response(mapped)


class LeaveRequestActionView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.manage'

    def patch(self, request, pk):
        action = request.data.get('action')
        lr = LeaveRequest.objects.filter(pk=pk, store=request.user.store).first()
        if not lr:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        if action == 'approve':
            lr.status = 'approved'
            lr.approved_by = request.user
            lr.approved_at = timezone.now()
        elif action == 'reject':
            lr.status = 'rejected'
            lr.rejection_reason = request.data.get('rejection_reason', '')
        else:
            return Response({'detail': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)
        lr.save()
        return Response({'status': lr.status})
