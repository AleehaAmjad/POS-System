"""Serializers matching VendorVault HR/Tax UI API contracts."""

from decimal import Decimal

from rest_framework import serializers

from .models import (
    AttendanceCorrectionRequest,
    AttendanceRecord,
    Branch,
    Department,
    Designation,
    Employee,
    HRAuditLog,
    LeaveBalance,
    LeaveRequest,
    LeaveType,
    OvertimeSettings,
    SalaryStructure,
    Shift,
    ShiftAssignment,
)


class EnterpriseEmployeeListSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source='name')
    department = serializers.PrimaryKeyRelatedField(
        queryset=Department.all_objects.all(), source='org_department', allow_null=True, required=False
    )
    designation = serializers.PrimaryKeyRelatedField(
        queryset=Designation.all_objects.all(), source='org_designation', allow_null=True, required=False
    )
    branch = serializers.PrimaryKeyRelatedField(
        queryset=Branch.all_objects.all(),
        source='org_branch',
        allow_null=True,
        required=False,
    )
    department_name = serializers.SerializerMethodField()
    designation_name = serializers.SerializerMethodField()
    branch_name = serializers.SerializerMethodField()
    gross_salary = serializers.SerializerMethodField()
    has_portal_login = serializers.SerializerMethodField()
    portal_username = serializers.SerializerMethodField()
    create_portal_login = serializers.BooleanField(write_only=True, required=False, default=False)
    portal_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    portal_username_input = serializers.CharField(write_only=True, required=False, allow_blank=True)
    portal_role = serializers.ChoiceField(
        write_only=True,
        required=False,
        choices=('employee', 'cashier'),
        allow_blank=True,
    )

    class Meta:
        model = Employee
        fields = (
            'id',
            'emp_code',
            'full_name',
            'cnic',
            'email',
            'phone',
            'department',
            'department_name',
            'designation',
            'designation_name',
            'branch',
            'branch_name',
            'joining_date',
            'status',
            'gross_salary',
            'has_portal_login',
            'portal_username',
            'create_portal_login',
            'portal_password',
            'portal_username_input',
            'portal_role',
        )

    def get_department_name(self, obj):
        if obj.org_department_id:
            return obj.org_department.name
        return obj.department or ''

    def get_designation_name(self, obj):
        if obj.org_designation_id:
            return obj.org_designation.title
        return obj.role_label or ''

    def get_branch_name(self, obj):
        return obj.org_branch.name if obj.org_branch_id else ''

    def get_has_portal_login(self, obj):
        return bool(obj.user_id)

    def get_portal_username(self, obj):
        if not obj.user_id:
            return None
        return obj.user.username

    def get_gross_salary(self, obj):
        try:
            s = obj.salary_structure
            total = (
                (s.basic_salary or Decimal('0'))
                + (s.house_allowance or Decimal('0'))
                + (s.transport or Decimal('0'))
                + (s.medical or Decimal('0'))
                + (s.other_allowances or Decimal('0'))
            )
            return str(total.quantize(Decimal('0.01')))
        except SalaryStructure.DoesNotExist:
            if obj.monthly_salary:
                return str(obj.monthly_salary)
        return None

    def _pop_portal_fields(self, validated_data):
        create_portal = validated_data.pop('create_portal_login', False)
        portal_password = validated_data.pop('portal_password', '')
        portal_username = validated_data.pop('portal_username_input', '')
        portal_role = (validated_data.pop('portal_role', '') or '').strip() or None
        return create_portal, portal_password, portal_username, portal_role

    def create(self, validated_data):
        create_portal, portal_password, portal_username, portal_role = self._pop_portal_fields(validated_data)
        name = validated_data.pop('name', None) or validated_data.get('full_name', '')
        if 'full_name' in self.initial_data and not name:
            name = self.initial_data['full_name']
        validated_data['name'] = name
        dept = validated_data.get('org_department')
        if dept:
            validated_data['department'] = dept.name
        des = validated_data.get('org_designation')
        if des:
            validated_data['role_label'] = des.title
        employee = super().create(validated_data)
        if create_portal:
            from .portal_users import ensure_employee_portal_user, infer_portal_role

            ensure_employee_portal_user(
                employee,
                password=portal_password,
                username=portal_username or None,
                portal_role=infer_portal_role(
                    department=employee.org_department,
                    designation=employee.org_designation,
                    explicit=portal_role,
                ),
            )
        return employee

    def update(self, instance, validated_data):
        create_portal, portal_password, portal_username, portal_role = self._pop_portal_fields(validated_data)
        if 'name' not in validated_data and 'full_name' in self.initial_data:
            validated_data['name'] = self.initial_data['full_name']
        dept = validated_data.get('org_department')
        if dept:
            validated_data['department'] = dept.name
        des = validated_data.get('org_designation')
        if des:
            validated_data['role_label'] = des.title
        employee = super().update(instance, validated_data)
        if create_portal:
            from .portal_users import ensure_employee_portal_user, infer_portal_role

            ensure_employee_portal_user(
                employee,
                password=portal_password,
                username=portal_username or None,
                portal_role=infer_portal_role(
                    department=employee.org_department,
                    designation=employee.org_designation,
                    explicit=portal_role,
                ),
            )
        return employee

    def to_internal_value(self, data):
        payload = dict(data)
        if 'full_name' in payload and 'name' not in payload:
            payload['name'] = payload['full_name']
        return super().to_internal_value(payload)


class EnterpriseEmployeeDetailSerializer(EnterpriseEmployeeListSerializer):
    class Meta(EnterpriseEmployeeListSerializer.Meta):
        fields = EnterpriseEmployeeListSerializer.Meta.fields + ('monthly_salary',)


class HRAuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    timestamp = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = HRAuditLog
        fields = (
            'id',
            'user',
            'user_name',
            'action',
            'model_name',
            'object_id',
            'old_value',
            'new_value',
            'ip_address',
            'module',
            'timestamp',
        )

    def get_user_name(self, obj):
        if not obj.user_id:
            return 'System'
        u = obj.user
        return getattr(u, 'get_full_name', lambda: '')() or getattr(u, 'username', 'User')


class ShiftSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shift
        fields = ('id', 'name', 'start_time', 'end_time', 'working_hours', 'grace_minutes')


class ShiftAssignmentSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    shift_name = serializers.CharField(source='shift.name', read_only=True)

    class Meta:
        model = ShiftAssignment
        fields = ('id', 'employee', 'employee_name', 'shift', 'shift_name', 'effective_from', 'effective_to')


class OvertimeSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = OvertimeSettings
        fields = (
            'id',
            'overtime_rate',
            'min_overtime_hours',
            'weekend_rate',
            'auto_approve_under_2h',
            'updated_at',
        )
        read_only_fields = ('id', 'updated_at')


def _normalize_time_value(value):
    if value is None or value == '':
        return None
    text = str(value).strip()
    if len(text) == 5 and text[2] == ':':
        return f'{text}:00'
    return text


def _status_from_request_payload(data) -> str | None:
    notes = data.get('notes')
    if notes in ('present', 'late', 'absent', 'on-leave'):
        return notes
    if data.get('is_present') is False:
        return 'absent'
    if data.get('is_late'):
        return 'late'
    if data.get('is_present'):
        return 'present'
    return None


class AttendanceLogCompatSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    date = serializers.DateField(source='work_date')
    is_present = serializers.SerializerMethodField()
    is_late = serializers.SerializerMethodField()
    overtime_hours = serializers.DecimalField(source='hours_worked', max_digits=5, decimal_places=2, required=False)
    source = serializers.SerializerMethodField()
    notes = serializers.CharField(source='status', required=False)

    class Meta:
        model = AttendanceRecord
        fields = (
            'id',
            'employee',
            'employee_name',
            'date',
            'check_in',
            'check_out',
            'is_present',
            'is_late',
            'overtime_hours',
            'source',
            'notes',
        )

    def get_is_present(self, obj):
        return obj.status in ('present', 'late')

    def get_is_late(self, obj):
        return obj.status == 'late'

    def get_source(self, obj):
        return 'manual'

    def validate(self, attrs):
        request = self.context.get('request')
        if request is not None:
            status_val = _status_from_request_payload(request.data)
            if status_val:
                attrs['status'] = status_val
        for field in ('check_in', 'check_out'):
            if field in attrs:
                attrs[field] = _normalize_time_value(attrs[field])
        return attrs


class LeaveRequestCompatSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    leave_type_name = serializers.CharField(source='leave_type.name', read_only=True)
    employee = serializers.PrimaryKeyRelatedField(queryset=Employee.all_objects.all(), required=False)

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


class LeaveBalanceSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    leave_type_name = serializers.CharField(source='leave_type.name', read_only=True)

    class Meta:
        model = LeaveBalance
        fields = (
            'id',
            'employee',
            'employee_name',
            'leave_type',
            'leave_type_name',
            'year',
            'allocated',
            'used',
            'remaining',
        )


class AttendanceCorrectionSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    date = serializers.DateField(source='work_date')
    employee = serializers.PrimaryKeyRelatedField(queryset=Employee.all_objects.all(), required=False)

    class Meta:
        model = AttendanceCorrectionRequest
        fields = (
            'id',
            'employee',
            'employee_name',
            'date',
            'requested_check_in',
            'requested_check_out',
            'reason',
            'status',
            'reviewed_at',
            'rejection_reason',
            'created_at',
        )
        read_only_fields = ('status', 'reviewed_at', 'rejection_reason', 'created_at')

    def validate(self, attrs):
        for field in ('requested_check_in', 'requested_check_out'):
            if field in attrs:
                attrs[field] = _normalize_time_value(attrs[field])
        return attrs
