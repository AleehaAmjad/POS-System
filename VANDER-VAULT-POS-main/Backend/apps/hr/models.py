from decimal import Decimal

from django.conf import settings
from django.db import models

from core.mixins import TenantModel


class Employee(TenantModel):
    """HR employee record for the store (may or may not have login credentials)."""

    STATUS_CHOICES = (
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('terminated', 'Terminated'),
        ('on_leave', 'On Leave'),
    )

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='employee_profile',
    )
    emp_code = models.CharField(max_length=20, blank=True)
    name = models.CharField(max_length=200)
    cnic = models.CharField(max_length=15, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=15, blank=True)
    role_label = models.CharField(max_length=100, blank=True)
    department = models.CharField(max_length=100, blank=True)
    org_branch = models.ForeignKey(
        'Branch', on_delete=models.SET_NULL, null=True, blank=True, related_name='employees'
    )
    org_department = models.ForeignKey(
        'Department', on_delete=models.SET_NULL, null=True, blank=True, related_name='employees'
    )
    org_designation = models.ForeignKey(
        'Designation', on_delete=models.SET_NULL, null=True, blank=True, related_name='employees'
    )
    joining_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    monthly_salary = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text='Base monthly salary for payroll engine (same currency as store operations).',
    )

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class Branch(TenantModel):
    name = models.CharField(max_length=100)
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Department(TenantModel):
    PORTAL_ROLE_EMPLOYEE = 'employee'
    PORTAL_ROLE_CASHIER = 'cashier'
    PORTAL_ROLE_CHOICES = (
        ('', 'Default (employee portal only)'),
        (PORTAL_ROLE_EMPLOYEE, 'Employee portal'),
        (PORTAL_ROLE_CASHIER, 'Cashier (POS + employee portal)'),
    )

    name = models.CharField(max_length=100)
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='departments', null=True, blank=True)
    default_portal_role = models.CharField(
        max_length=20,
        choices=PORTAL_ROLE_CHOICES,
        blank=True,
        default='',
        help_text='Login role for staff in this department when HR creates a portal account.',
    )

    def __str__(self):
        return self.name


class Designation(TenantModel):
    title = models.CharField(max_length=100)
    department = models.ForeignKey(
        Department, on_delete=models.CASCADE, related_name='designations', null=True, blank=True
    )
    compensation_defaults = models.JSONField(
        default=dict,
        blank=True,
        help_text='Default salary package for this designation (used before employee assignment).',
    )

    def __str__(self):
        return self.title


class AttendanceRecord(TenantModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendance')
    work_date = models.DateField()
    check_in = models.TimeField(null=True, blank=True)
    check_out = models.TimeField(null=True, blank=True)
    status = models.CharField(max_length=30, default='present')
    hours_worked = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    class Meta:
        ordering = ['-work_date', 'employee_id']


class SalaryStructure(TenantModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name='salary_structure')
    basic_salary = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0'))
    house_allowance = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0'))
    transport = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0'))
    medical = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0'))
    other_allowances = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0'))
    provident_fund_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('0'))
    eobi = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0'))
    effective_from = models.DateField(null=True, blank=True)

    def __str__(self):
        return f'Salary structure for {self.employee_id}'


class LeaveType(TenantModel):
    name = models.CharField(max_length=100)
    max_days_yearly = models.PositiveIntegerField(default=0)
    is_paid = models.BooleanField(default=True)
    carry_forward = models.BooleanField(default=False)

    def __str__(self):
        return self.name


class LeaveRequest(TenantModel):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    )

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='leave_requests')
    leave_type = models.ForeignKey(LeaveType, on_delete=models.PROTECT, related_name='requests')
    from_date = models.DateField()
    to_date = models.DateField()
    days = models.PositiveIntegerField(default=1)
    reason = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='leave_approvals',
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)


class LeaveBalance(TenantModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='leave_balances')
    leave_type = models.ForeignKey(LeaveType, on_delete=models.CASCADE)
    year = models.PositiveIntegerField()
    allocated = models.PositiveIntegerField(default=0)
    used = models.PositiveIntegerField(default=0)
    remaining = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ('employee', 'leave_type', 'year')


class AttendanceCorrectionRequest(TenantModel):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    )

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='correction_requests')
    work_date = models.DateField()
    requested_check_in = models.TimeField(null=True, blank=True)
    requested_check_out = models.TimeField(null=True, blank=True)
    reason = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='attendance_corrections_reviewed',
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)

    class Meta:
        ordering = ['-created_at']


class Shift(TenantModel):
    name = models.CharField(max_length=50)
    start_time = models.TimeField()
    end_time = models.TimeField()
    working_hours = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal('8'))
    grace_minutes = models.PositiveIntegerField(default=15)

    def __str__(self):
        return self.name


class ShiftAssignment(TenantModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='shift_assignments')
    shift = models.ForeignKey(Shift, on_delete=models.CASCADE)
    effective_from = models.DateField()
    effective_to = models.DateField(null=True, blank=True)


class OvertimeSettings(TenantModel):
    overtime_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('1.5'))
    min_overtime_hours = models.PositiveIntegerField(default=1)
    weekend_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('2.0'))
    auto_approve_under_2h = models.BooleanField(default=False)

    class Meta:
        verbose_name_plural = 'Overtime settings'


class HRAuditLog(TenantModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='hr_audit_logs',
    )
    action = models.CharField(max_length=50)
    model_name = models.CharField(max_length=100)
    object_id = models.CharField(max_length=50, blank=True)
    old_value = models.JSONField(null=True, blank=True)
    new_value = models.JSONField(null=True, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    module = models.CharField(max_length=50, default='hr')

    class Meta:
        ordering = ['-created_at']


class HRReportRecord(TenantModel):
    """Persisted HR report export (CSV) for download and audit."""

    REPORT_TYPES = (
        ('payroll', 'Payroll'),
        ('attendance', 'Attendance'),
        ('leave', 'Leave balances'),
        ('headcount', 'Headcount'),
        ('joiners', 'New joiners'),
        ('taxded', 'Tax deductions'),
    )

    report_type = models.CharField(max_length=30, choices=REPORT_TYPES)
    title = models.CharField(max_length=200)
    period_month = models.PositiveSmallIntegerField(null=True, blank=True)
    period_year = models.PositiveIntegerField()
    file_format = models.CharField(max_length=10, default='csv')
    content = models.TextField()
    generated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='hr_reports_generated',
    )

    class Meta:
        ordering = ['-created_at']
