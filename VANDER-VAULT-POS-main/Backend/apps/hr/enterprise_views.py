"""Enterprise HR endpoints (compatible with extended HR frontend API)."""

from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.rbac.permissions import RbacPermission
from core.mixins import ModuleRbacMixin, OrmTenantContextMixin, StoreScopedViewSetMixin

from .models import (
    AttendanceRecord,
    Branch,
    Department,
    Designation,
    Employee,
    HRAuditLog,
    LeaveRequest,
    LeaveType,
    OvertimeSettings,
    SalaryStructure,
    Shift,
    ShiftAssignment,
)
from .enterprise_serializers import (
    EnterpriseEmployeeListSerializer,
    HRAuditLogSerializer,
    OvertimeSettingsSerializer,
    ShiftAssignmentSerializer,
    ShiftSerializer,
)
from .serializers import EmployeeSerializer


class HRDashboardView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def get(self, request):
        store = request.user.store
        employees = Employee.objects.filter(store=store)
        today = timezone.now().date()
        on_leave_today = LeaveRequest.objects.filter(
            store=store,
            status='approved',
            from_date__lte=today,
            to_date__gte=today,
        ).values('employee').distinct().count()
        return Response(
            {
                'total_employees': employees.count(),
                'active_employees': employees.filter(status='active').count(),
                'on_leave': employees.filter(status='on_leave').count(),
                'on_leave_today': on_leave_today,
                'departments': Department.objects.filter(store=store).count(),
                'new_this_month': employees.filter(
                    joining_date__month=today.month,
                    joining_date__year=today.year,
                ).count(),
                'pending_leave_requests': LeaveRequest.objects.filter(store=store, status='pending').count(),
                'attendance_today': AttendanceRecord.objects.filter(store=store, work_date=today).count(),
            }
        )


class BranchViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Branch.all_objects.all()
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'

    def get_serializer_class(self):
        from rest_framework import serializers

        class BranchSerializer(serializers.ModelSerializer):
            class Meta:
                model = Branch
                fields = ('id', 'name', 'address', 'city', 'is_active', 'created_at')
                read_only_fields = ('id', 'created_at')

        return BranchSerializer


class DepartmentViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Department.all_objects.all()
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'

    def get_serializer_class(self):
        from rest_framework import serializers

        class DepartmentSerializer(serializers.ModelSerializer):
            class Meta:
                model = Department
                fields = ('id', 'name', 'branch', 'default_portal_role', 'created_at')
                read_only_fields = ('id', 'created_at')

        return DepartmentSerializer

    def perform_create(self, serializer):
        store = self.request.user.store
        branch = serializer.validated_data.get('branch')
        if not branch:
            branch = Branch.objects.filter(store=store, is_active=True).order_by('id').first()
        serializer.save(store=store, branch=branch)


class DesignationViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Designation.all_objects.all()
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'

    def get_serializer_class(self):
        from rest_framework import serializers

        class DesignationSerializer(serializers.ModelSerializer):
            department_name = serializers.CharField(source='department.name', read_only=True)

            class Meta:
                model = Designation
                fields = ('id', 'title', 'department', 'department_name', 'compensation_defaults')
                read_only_fields = ('id', 'department_name')

        return DesignationSerializer


class SalaryStructureViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = SalaryStructure.all_objects.all().select_related('employee')
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'

    def get_serializer_class(self):
        from rest_framework import serializers

        class SalaryStructureSerializer(serializers.ModelSerializer):
            employee_name = serializers.CharField(source='employee.name', read_only=True)

            class Meta:
                model = SalaryStructure
                fields = (
                    'id',
                    'employee',
                    'employee_name',
                    'basic_salary',
                    'house_allowance',
                    'transport',
                    'medical',
                    'other_allowances',
                    'provident_fund_pct',
                    'eobi',
                    'effective_from',
                    'created_at',
                )
                read_only_fields = ('id', 'created_at', 'employee_name')

        return SalaryStructureSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        employee = serializer.validated_data.get('employee')
        
        # If structure already exists, update it instead of failing
        if employee and hasattr(employee, 'salary_structure'):
            instance = employee.salary_structure
            serializer = self.get_serializer(instance, data=request.data, partial=False)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            return Response(serializer.data)
            
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class LeaveTypeViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = LeaveType.all_objects.all()
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'

    def get_serializer_class(self):
        from rest_framework import serializers

        class LeaveTypeSerializer(serializers.ModelSerializer):
            class Meta:
                model = LeaveType
                fields = ('id', 'name', 'max_days_yearly', 'is_paid', 'carry_forward')

        return LeaveTypeSerializer


class LeaveRequestViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = LeaveRequest.all_objects.all().select_related('employee', 'leave_type')
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'

    def get_serializer_class(self):
        from rest_framework import serializers

        class LeaveRequestSerializer(serializers.ModelSerializer):
            employee_name = serializers.CharField(source='employee.name', read_only=True)
            leave_type_name = serializers.CharField(source='leave_type.name', read_only=True)

            class Meta:
                model = LeaveRequest
                fields = (
                    'id',
                    'employee',
                    'employee_name',
                    'leave_type',
                    'leave_type_name',
                    'from_date',
                    'to_date',
                    'days',
                    'reason',
                    'status',
                    'approved_at',
                    'rejection_reason',
                    'created_at',
                )
                read_only_fields = ('status', 'approved_at', 'rejection_reason', 'created_at')

        return LeaveRequestSerializer


class ShiftViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Shift.all_objects.all()
    serializer_class = ShiftSerializer
    rbac_view_codename = 'hr.view'
    rbac_manage_codename = 'hr.manage'


class ShiftAssignmentListCreate(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = ShiftAssignmentSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def get_queryset(self):
        return ShiftAssignment.objects.filter(store=self.request.user.store).select_related('employee', 'shift')

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)


class OvertimeSettingsView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def get(self, request):
        obj, _ = OvertimeSettings.objects.get_or_create(
            store=request.user.store,
            defaults={
                'overtime_rate': 1.5,
                'min_overtime_hours': 1,
                'weekend_rate': 2.0,
            },
        )
        return Response(OvertimeSettingsSerializer(obj).data)

    def patch(self, request):
        self.rbac_permission = 'hr.manage'
        obj, _ = OvertimeSettings.objects.get_or_create(store=request.user.store)
        ser = OvertimeSettingsSerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)


class HRAuditLogListView(OrmTenantContextMixin, generics.ListAPIView):
    serializer_class = HRAuditLogSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def get_queryset(self):
        return HRAuditLog.objects.filter(store=self.request.user.store).select_related('user').order_by('-created_at')


class HREmployeeAliasListCreate(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = EnterpriseEmployeeListSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        return Employee.objects.filter(store=self.request.user.store).order_by('name')

    def get_rbac_permission(self):
        return 'hr.view' if self.request.method == 'GET' else 'hr.manage'

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)


class HREmployeeAliasDetail(OrmTenantContextMixin, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EnterpriseEmployeeListSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_queryset(self):
        return Employee.objects.filter(store=self.request.user.store)

    def get_rbac_permission(self):
        return 'hr.view' if self.request.method == 'GET' else 'hr.manage'
