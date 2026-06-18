"""Payroll calculation (period, attendance, salary, OT, allowances, deductions)."""

from collections import defaultdict
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.hr.models import AttendanceRecord, Employee, SalaryStructure
from apps.tax.fbr import get_monthly_tax

from .models import PayrollLine, PayrollRun

WORK_DAYS_MONTH = Decimal('22')
MONTHLY_HOURS = Decimal('160')
OT_MULTIPLIER = Decimal('1.5')
DEFAULT_WITHHOLDING_RATE = Decimal('0.05')


def _days_hours_for_employee(store_id: int, employee_id: int, start, end):
    qs = AttendanceRecord.objects.filter(
        store_id=store_id,
        employee_id=employee_id,
        work_date__gte=start,
        work_date__lte=end,
    )
    hours_by_day = defaultdict(lambda: Decimal('0'))
    for rec in qs:
        hours_by_day[rec.work_date] += rec.hours_worked or Decimal('0')
    present_days = Decimal(len(hours_by_day))
    total_hours = sum(hours_by_day.values(), Decimal('0'))
    regular_hours = Decimal('0')
    for _d, h in hours_by_day.items():
        cap = Decimal('8')
        regular_hours += min(h, cap)
    ot_hours = max(Decimal('0'), total_hours - regular_hours)
    return present_days, total_hours, regular_hours, ot_hours


@transaction.atomic
def recalculate_payroll_run(run: PayrollRun) -> int:
    """Rebuild lines from active employees + attendance. Returns line count."""
    if run.status != PayrollRun.STATUS_DRAFT:
        raise ValueError('Only draft runs can be recalculated.')
    run.lines.all().delete()
    created = 0
    employees = Employee.objects.filter(store=run.store, status='active').order_by('name')
    for emp in employees:
        present_days, _total_h, regular_h, ot_h = _days_hours_for_employee(
            run.store_id, emp.id, run.period_start, run.period_end
        )
        base_salary = emp.monthly_salary or Decimal('0')
        allowance = Decimal('0')
        try:
            structure = emp.salary_structure
            base_salary = (
                (structure.basic_salary or Decimal('0'))
                + (structure.house_allowance or Decimal('0'))
                + (structure.transport or Decimal('0'))
                + (structure.medical or Decimal('0'))
                + (structure.other_allowances or Decimal('0'))
            )
            allowance = Decimal('0')
        except SalaryStructure.DoesNotExist:
            pass
        except AttributeError:
            pass
        if present_days > WORK_DAYS_MONTH:
            present_days = WORK_DAYS_MONTH
        regular_pay = (base_salary / WORK_DAYS_MONTH) * present_days if base_salary else Decimal('0')
        hourly = base_salary / MONTHLY_HOURS if base_salary and MONTHLY_HOURS else Decimal('0')
        ot_pay = ot_h * hourly * OT_MULTIPLIER
        gross = regular_pay + ot_pay + allowance
        annual_gross = gross * Decimal('12')
        fbr_withholding = get_monthly_tax(annual_gross, run.store_id)
        if fbr_withholding > 0:
            withholding = min(fbr_withholding, gross)
        else:
            withholding = min(gross * DEFAULT_WITHHOLDING_RATE, gross)
        eobi = Decimal('0')
        try:
            structure = emp.salary_structure
            eobi = structure.eobi or Decimal('0')
            withholding = min(withholding + eobi, gross)
        except Exception:
            pass
        net = gross - withholding
        payslip = {
            'version': 1,
            'generatedAt': timezone.now().isoformat(),
            'employee': {'id': emp.id, 'name': emp.name, 'email': emp.email},
            'period': {'start': run.period_start.isoformat(), 'end': run.period_end.isoformat()},
            'components': {
                'presentDays': float(present_days),
                'regularHours': float(regular_h),
                'overtimeHours': float(ot_h),
                'monthlySalary': float(base_salary),
                'regularPay': float(regular_pay),
                'overtimePay': float(ot_pay),
                'allowances': float(allowance),
                'withholdingRate': float(DEFAULT_WITHHOLDING_RATE),
            },
            'totals': {'gross': float(gross), 'deductions': float(withholding), 'net': float(net)},
        }
        PayrollLine.objects.create(
            run=run,
            employee=emp,
            hours_regular=regular_h,
            hours_overtime=ot_h,
            base_amount=regular_pay,
            overtime_amount=ot_pay,
            allowance_amount=allowance,
            deduction_amount=withholding,
            gross_amount=gross,
            net_amount=net,
            payslip_payload=payslip,
        )
        created += 1
    return created


def payroll_run_totals(run: PayrollRun):
    agg = run.lines.aggregate(
        g=Sum('gross_amount'),
        n=Sum('net_amount'),
        d=Sum('deduction_amount'),
    )
    return (
        agg['g'] or Decimal('0'),
        agg['n'] or Decimal('0'),
        agg['d'] or Decimal('0'),
    )
