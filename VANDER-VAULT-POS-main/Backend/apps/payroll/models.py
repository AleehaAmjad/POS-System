from decimal import Decimal

from django.conf import settings
from django.db import models

from core.mixins import TenantModel


class PayrollRun(TenantModel):
    """Period payroll batch with approval and GL posting."""

    STATUS_DRAFT = 'draft'
    STATUS_SUBMITTED = 'submitted'
    STATUS_APPROVED = 'approved'
    STATUS_POSTED = 'posted'
    STATUS_REVERSED = 'reversed'

    STATUS_CHOICES = (
        (STATUS_DRAFT, 'Draft'),
        (STATUS_SUBMITTED, 'Submitted'),
        (STATUS_APPROVED, 'Approved'),
        (STATUS_POSTED, 'Posted'),
        (STATUS_REVERSED, 'Reversed'),
    )

    period_start = models.DateField()
    period_end = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_DRAFT, db_index=True)
    notes = models.TextField(blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    posted_at = models.DateTimeField(null=True, blank=True)
    reversed_at = models.DateTimeField(null=True, blank=True)
    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='payroll_runs_submitted',
    )
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='payroll_runs_approved',
    )
    journal_entry = models.ForeignKey(
        'accounting.JournalEntry',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='payroll_runs',
    )
    reversing_journal_entry = models.ForeignKey(
        'accounting.JournalEntry',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='payroll_reversals',
    )

    class Meta:
        ordering = ['-period_end', '-id']
        constraints = [
            models.UniqueConstraint(
                fields=['store', 'period_start', 'period_end'],
                name='uniq_payroll_run_period_per_store',
            ),
        ]

    def __str__(self):
        return f'Payroll {self.period_start}–{self.period_end} ({self.status})'


class PayrollLine(models.Model):
    """Computed pay line per employee for a run (scoped via run.store)."""

    run = models.ForeignKey(PayrollRun, on_delete=models.CASCADE, related_name='lines')
    employee = models.ForeignKey('hr.Employee', on_delete=models.PROTECT, related_name='payroll_lines')
    hours_regular = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0'))
    hours_overtime = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0'))
    base_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    overtime_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    allowance_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    deduction_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    gross_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    net_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    payslip_payload = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['employee__name']
        constraints = [
            models.UniqueConstraint(fields=['run', 'employee'], name='uniq_payroll_line_employee'),
        ]

    def __str__(self):
        return f'{self.run_id}:{self.employee_id}'
