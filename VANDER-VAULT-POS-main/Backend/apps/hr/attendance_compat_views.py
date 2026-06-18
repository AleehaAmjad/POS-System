"""Attendance / leave API compatible with VendorVault HR frontend."""

from django.db.models import Sum
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.rbac.permissions import RbacPermission
from apps.payroll.models import PayrollLine
from core.mixins import OrmTenantContextMixin, StoreScopedViewSetMixin

from .models import AttendanceCorrectionRequest, AttendanceRecord, Employee, LeaveBalance, LeaveRequest, LeaveType
from .enterprise_serializers import (
    AttendanceCorrectionSerializer,
    AttendanceLogCompatSerializer,
    LeaveBalanceSerializer,
    LeaveRequestCompatSerializer,
)


def ensure_default_leave_types(store):
    qs = LeaveType.objects.filter(store=store)
    if qs.exists():
        return list(qs)
    created = [
        LeaveType.objects.create(store=store, name='Casual Leave', max_days_yearly=15, is_paid=True, carry_forward=False),
        LeaveType.objects.create(store=store, name='Sick Leave', max_days_yearly=10, is_paid=True, carry_forward=False),
        LeaveType.objects.create(store=store, name='Annual Leave', max_days_yearly=20, is_paid=True, carry_forward=True),
    ]
    return created


def sync_leave_balances_for_store(store, year=None):
    year = year or timezone.now().year
    types = list(LeaveType.objects.filter(store=store))
    if not types:
        types = ensure_default_leave_types(store)
    employees = Employee.objects.filter(store=store, status='active')
    for emp in employees:
        for lt in types:
            allocated = lt.max_days_yearly or 0
            used = (
                LeaveRequest.objects.filter(
                    store=store,
                    employee=emp,
                    leave_type=lt,
                    status='approved',
                    from_date__year=year,
                ).aggregate(total=Sum('days'))['total']
                or 0
            )
            remaining = max(allocated - used, 0)
            LeaveBalance.objects.update_or_create(
                store=store,
                employee=emp,
                leave_type=lt,
                year=year,
                defaults={'allocated': allocated, 'used': used, 'remaining': remaining},
            )


class AttendanceLogListCreateCompat(OrmTenantContextMixin, generics.ListCreateAPIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    serializer_class = AttendanceLogCompatSerializer

    def get_rbac_permission(self):
        return 'hr.view' if self.request.method == 'GET' else 'hr.manage'

    def get_queryset(self):
        qs = AttendanceRecord.objects.filter(store=self.request.user.store).select_related('employee')
        employee = self.request.query_params.get('employee')
        work_date = self.request.query_params.get('date')
        month = self.request.query_params.get('month')
        year = self.request.query_params.get('year')
        if employee:
            qs = qs.filter(employee_id=employee)
        if work_date:
            qs = qs.filter(work_date=work_date)
        if month and year:
            qs = qs.filter(work_date__month=month, work_date__year=year)
        return qs.order_by('-work_date')

    def perform_create(self, serializer):
        data = serializer.validated_data
        status_val = 'present' if data.get('status', 'present') == 'present' else data.get('status', 'present')
        if self.request.data.get('is_present') is False:
            status_val = 'absent'
        serializer.save(store=self.request.user.store, status=status_val)


class AttendanceLogDetailCompat(OrmTenantContextMixin, generics.RetrieveUpdateAPIView):
    serializer_class = AttendanceLogCompatSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.manage'

    def get_queryset(self):
        return AttendanceRecord.objects.filter(store=self.request.user.store)


class BulkAttendanceUploadView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.manage'

    def post(self, request):
        records = request.data.get('records', [])
        created = updated = 0
        errors = []
        store = request.user.store
        for record in records:
            try:
                status_val = 'present' if record.get('is_present', True) else 'absent'
                obj, was_created = AttendanceRecord.objects.update_or_create(
                    store=store,
                    employee_id=record['employee'],
                    work_date=record['date'],
                    defaults={
                        'check_in': record.get('check_in'),
                        'check_out': record.get('check_out'),
                        'status': status_val,
                        'hours_worked': record.get('overtime_hours', 0),
                    },
                )
                if was_created:
                    created += 1
                else:
                    updated += 1
            except Exception as exc:
                errors.append({'record': record, 'error': str(exc)})
        return Response({'created': created, 'updated': updated, 'errors': errors})


class LeaveTypeCompatList(OrmTenantContextMixin, generics.ListCreateAPIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated(), RbacPermission()]

    def get_serializer_class(self):
        from rest_framework import serializers

        class LT(serializers.ModelSerializer):
            class Meta:
                model = LeaveType
                fields = ('id', 'name', 'max_days_yearly', 'is_paid', 'carry_forward')

        return LT

    def get_rbac_permission(self):
        return 'hr.view' if self.request.method == 'GET' else 'hr.manage'

    def get_queryset(self):
        store = self.request.user.store
        ensure_default_leave_types(store)
        return LeaveType.objects.filter(store=store)

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)
        sync_leave_balances_for_store(self.request.user.store)


class LeaveTypeDetailCompat(OrmTenantContextMixin, generics.RetrieveUpdateDestroyAPIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.manage'

    def get_queryset(self):
        return LeaveType.objects.filter(store=self.request.user.store)

    def get_serializer_class(self):
        from rest_framework import serializers

        class LT(serializers.ModelSerializer):
            class Meta:
                model = LeaveType
                fields = ('id', 'name', 'max_days_yearly', 'is_paid', 'carry_forward')

        return LT


class LeaveRequestCompatList(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = LeaveRequestCompatSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_rbac_permission(self):
        return 'hr.view' if self.request.method in ('GET', 'HEAD') else 'hr.manage'

    def get_queryset(self):
        qs = LeaveRequest.objects.filter(store=self.request.user.store).select_related('employee', 'leave_type')
        st = self.request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        return qs.order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)


class LeaveRequestDetailCompat(OrmTenantContextMixin, generics.RetrieveUpdateAPIView):
    serializer_class = LeaveRequestCompatSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def get_queryset(self):
        return LeaveRequest.objects.filter(store=self.request.user.store)


class LeaveApprovalCompat(OrmTenantContextMixin, APIView):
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
        if lr.status == 'approved':
            sync_leave_balances_for_store(request.user.store, lr.from_date.year)
        return Response(LeaveRequestCompatSerializer(lr).data)


class LeaveBalanceList(OrmTenantContextMixin, generics.ListAPIView):
    serializer_class = LeaveBalanceSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def get_queryset(self):
        store = self.request.user.store
        year = self.request.query_params.get('year')
        year_int = int(year) if year else timezone.now().year
        sync_leave_balances_for_store(store, year_int)
        qs = LeaveBalance.objects.filter(store=store, year=year_int).select_related('employee', 'leave_type')
        return qs


class CorrectionRequestList(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = AttendanceCorrectionSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_rbac_permission(self):
        return 'hr.view' if self.request.method == 'GET' else 'hr.manage'

    def get_queryset(self):
        qs = AttendanceCorrectionRequest.objects.filter(store=self.request.user.store).select_related('employee')
        st = self.request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        return qs

    def perform_create(self, serializer):
        serializer.save(store=self.request.user.store)


class CorrectionRequestDetailCompat(OrmTenantContextMixin, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AttendanceCorrectionSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_rbac_permission(self):
        return 'hr.view' if self.request.method == 'GET' else 'hr.manage'

    def get_queryset(self):
        return AttendanceCorrectionRequest.objects.filter(store=self.request.user.store)


class CorrectionApprovalCompat(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.manage'

    def patch(self, request, pk):
        action = request.data.get('action')
        cr = AttendanceCorrectionRequest.objects.filter(pk=pk, store=request.user.store).first()
        if not cr:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        if action == 'approve':
            cr.status = 'approved'
            cr.reviewed_by = request.user
            cr.reviewed_at = timezone.now()
            AttendanceRecord.objects.update_or_create(
                store=request.user.store,
                employee=cr.employee,
                work_date=cr.work_date,
                defaults={
                    'check_in': cr.requested_check_in,
                    'check_out': cr.requested_check_out,
                    'status': 'present',
                },
            )
        elif action == 'reject':
            cr.status = 'rejected'
            cr.rejection_reason = request.data.get('rejection_reason', '')
        else:
            return Response({'detail': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)
        cr.save()
        return Response(AttendanceCorrectionSerializer(cr).data)


class MyAttendanceView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        emp = Employee.objects.filter(store=request.user.store, user=request.user).first()
        if not emp:
            return Response([])
        qs = AttendanceRecord.objects.filter(store=request.user.store, employee=emp).order_by('-work_date')[:60]
        return Response(AttendanceLogCompatSerializer(qs, many=True).data)


class MyLeavesView(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = LeaveRequestCompatSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        emp = Employee.objects.filter(store=self.request.user.store, user=self.request.user).first()
        if not emp:
            return LeaveRequest.objects.none()
        return LeaveRequest.objects.filter(store=self.request.user.store, employee=emp)

    def perform_create(self, serializer):
        emp = Employee.objects.filter(store=self.request.user.store, user=self.request.user).first()
        if not emp:
            raise ValidationError({'detail': 'No employee profile is linked to your account. Ask HR to link your login.'})
        serializer.save(store=self.request.user.store, employee=emp, status='pending')


class MyCorrectionsView(OrmTenantContextMixin, generics.ListCreateAPIView):
    serializer_class = AttendanceCorrectionSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        emp = Employee.objects.filter(store=self.request.user.store, user=self.request.user).first()
        if not emp:
            return AttendanceCorrectionRequest.objects.none()
        return AttendanceCorrectionRequest.objects.filter(store=self.request.user.store, employee=emp)

    def perform_create(self, serializer):
        emp = Employee.objects.filter(store=self.request.user.store, user=self.request.user).first()
        if not emp:
            raise ValidationError({'detail': 'No employee profile is linked to your account. Ask HR to link your login.'})
        serializer.save(store=self.request.user.store, employee=emp, status='pending')


class MyPayslipsView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        emp = Employee.objects.filter(store=request.user.store, user=request.user).first()
        if not emp:
            return Response([])
        lines = PayrollLine.objects.filter(run__store=request.user.store, employee=emp).select_related('run')[:24]
        rows = []
        for line in lines:
            payload = line.payslip_payload or {}
            rows.append(
                {
                    'id': line.id,
                    'month': line.run.period_start.month,
                    'year': line.run.period_start.year,
                    'gross_salary': str(line.gross_amount),
                    'net_salary': str(line.net_amount),
                    'total_deductions': str(line.deduction_amount),
                    'employee_name': line.employee.name,
                    'emp_code': line.employee.emp_code,
                    'payslip': payload,
                    'generated_at': payload.get('generatedAt') or line.run.approved_at or getattr(line.run, 'created_at', None),
                }
            )
        return Response(rows)
