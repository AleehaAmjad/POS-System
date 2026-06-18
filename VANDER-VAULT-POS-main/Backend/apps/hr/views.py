from django.db.models.deletion import ProtectedError
from rest_framework import viewsets
from rest_framework.exceptions import ValidationError

from core.mixins import ModuleRbacMixin, StoreScopedViewSetMixin

from .models import Employee, AttendanceRecord
from .serializers import EmployeeSerializer, AttendanceRecordSerializer
from .enterprise_serializers import EnterpriseEmployeeDetailSerializer, EnterpriseEmployeeListSerializer


class EmployeeViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Employee.all_objects.select_related(
        'org_department', 'org_designation', 'org_branch', 'salary_structure'
    ).all()

    def get_serializer_class(self):
        if self.action in ('retrieve', 'update', 'partial_update'):
            return EnterpriseEmployeeDetailSerializer
        return EnterpriseEmployeeListSerializer
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError:
            raise ValidationError(
                'This employee cannot be deleted because they are linked to payroll records. '
                'Set their status to terminated or inactive instead.'
            ) from None


class AttendanceViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = AttendanceRecord.all_objects.all().select_related('employee')
    serializer_class = AttendanceRecordSerializer
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'
