"""Payroll API payloads for VendorVault-compatible HR UI."""

from decimal import Decimal

from .models import PayrollLine, PayrollRun
from .serializers import PayrollRunSerializer


def payroll_run_compat_payload(run: PayrollRun) -> dict:
    data = PayrollRunSerializer(run).data
    data['month'] = run.period_start.month
    data['year'] = run.period_start.year
    entries = []
    for line in run.lines.select_related('employee').all():
        payload = line.payslip_payload or {}
        comp = payload.get('components', {})
        entries.append(
            {
                'id': line.id,
                'employee': line.employee_id,
                'employee_name': line.employee.name,
                'emp_code': line.employee.emp_code or '',
                'basic_salary': str(line.base_amount.quantize(Decimal('0.01'))),
                'house_allowance': '0.00',
                'transport': '0.00',
                'medical': '0.00',
                'other_allowances': str(line.allowance_amount.quantize(Decimal('0.01'))),
                'gross_salary': str(line.gross_amount.quantize(Decimal('0.01'))),
                'provident_fund': '0.00',
                'eobi': '0.00',
                'income_tax': str(line.deduction_amount.quantize(Decimal('0.01'))),
                'other_deductions': '0.00',
                'total_deductions': str(line.deduction_amount.quantize(Decimal('0.01'))),
                'net_salary': str(line.net_amount.quantize(Decimal('0.01'))),
                'days_worked': int(comp.get('presentDays', 0)),
                'leaves_taken': 0,
            }
        )
    data['entries'] = entries
    return data
