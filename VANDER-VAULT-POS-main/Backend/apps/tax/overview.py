"""Build tax overview payload from store-scoped sales and payroll (real line data)."""

from calendar import month_name, monthrange
from datetime import date
from decimal import Decimal

from django.db.models import Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone

from apps.hr.models import Employee
from apps.inventory.models import Product
from apps.payroll.models import PayrollLine, PayrollRun
from apps.sales.models import Sale

MONTHS_FULL = [month_name[i] for i in range(1, 13)]


def _month_key(dt) -> str:
    if not dt:
        return ''
    return month_name[dt.month]


def _line_status(run_status: str) -> str:
    if run_status == PayrollRun.STATUS_POSTED:
        return 'paid'
    if run_status in (PayrollRun.STATUS_APPROVED, PayrollRun.STATUS_SUBMITTED):
        return 'approved'
    return 'draft'


def build_tax_overview(store, year: int) -> dict:
    now = timezone.now().date()
    base = Sale.objects.filter(store=store, status='completed', created_at__year=year)

    annual_tax = base.aggregate(v=Sum('tax_amount'))['v'] or Decimal('0')
    annual_sales = base.aggregate(v=Sum('total_amount'))['v'] or Decimal('0')
    annual_subtotal = base.aggregate(v=Sum('subtotal_amount'))['v'] or Decimal('0')

    monthly_rows = (
        base.annotate(m=TruncMonth('created_at'))
        .values('m')
        .annotate(
            totalTax=Sum('tax_amount'),
            totalSales=Sum('total_amount'),
            taxable=Sum('subtotal_amount'),
        )
        .order_by('m')
    )

    sales_by_month: dict[str, dict] = {}
    for row in monthly_rows:
        if not row['m']:
            continue
        key = _month_key(row['m'])
        tax = row['totalTax'] or Decimal('0')
        sales_by_month[key] = {
            'totalTax': float(tax),
            'salesTax': float(tax),
            'totalSales': float(row['totalSales'] or 0),
            'taxableAmount': float(row['taxable'] or 0),
        }

    payroll_tax_by_month: dict[str, Decimal] = {}
    lines_qs = (
        PayrollLine.objects.filter(
            run__store=store,
            run__period_end__year=year,
            run__status__in=[
                PayrollRun.STATUS_POSTED,
                PayrollRun.STATUS_APPROVED,
                PayrollRun.STATUS_SUBMITTED,
            ],
        )
        .select_related('run', 'employee')
        .order_by('-run__period_end', 'employee__name')
    )

    payroll_detail_rows = []
    total_payroll_withheld = Decimal('0')
    for line in lines_qs:
        run = line.run
        emp = line.employee
        mkey = _month_key(run.period_end)
        ded = line.deduction_amount or Decimal('0')
        total_payroll_withheld += ded
        payroll_tax_by_month[mkey] = payroll_tax_by_month.get(mkey, Decimal('0')) + ded

        allowances = (line.overtime_amount or Decimal('0')) + (line.allowance_amount or Decimal('0'))

        payroll_detail_rows.append(
            {
                'id': f'PR-{line.id}',
                'employeeId': f'EMP{emp.id:05d}',
                'employeeName': emp.name,
                'month': mkey,
                'year': run.period_end.year,
                'basicSalary': float(line.base_amount or 0),
                'allowances': float(allowances),
                'grossSalary': float(line.gross_amount or 0),
                'incomeTax': float(ded),
                'eobi': 0.0,
                'otherDeductions': 0.0,
                'netSalary': float(line.net_amount or 0),
                'status': _line_status(run.status),
            }
        )

    monthly_by_key: dict[str, dict] = {}
    for key in MONTHS_FULL:
        s = sales_by_month.get(key, {})
        stax = s.get('totalTax', 0.0)
        ptax = float(payroll_tax_by_month.get(key, Decimal('0')))
        monthly_by_key[key] = {
            'totalTax': stax + ptax,
            'salesTax': float(stax),
            'payrollTax': ptax,
            'eobi': 0.0,
        }

    sales_tax_records = []
    for mi, key in enumerate(MONTHS_FULL, start=1):
        s = sales_by_month.get(key, {})
        total_sales = s.get('totalSales', 0.0)
        taxable = s.get('taxableAmount', 0.0)
        tax_amt = s.get('totalTax', 0.0)
        _, last_day = monthrange(year, mi)
        end_of_month = date(year, mi, last_day)
        filed = bool(total_sales > 0 and end_of_month < now)
        sales_tax_records.append(
            {
                'id': f'ST-{year}-{mi:02d}',
                'month': key,
                'monthNumber': mi,
                'year': year,
                'totalSales': round(total_sales, 2),
                'taxableAmount': round(taxable, 2),
                'gstCollected': round(tax_amt, 2),
                'salesTaxCollected': 0.0,
                'totalTaxCollected': round(tax_amt, 2),
                'status': 'filed' if filed else 'pending',
            }
        )

    payroll_run_summaries = []
    for run in (
        PayrollRun.objects.filter(store=store, status=PayrollRun.STATUS_POSTED, period_start__year=year)
        .order_by('-period_end')[:24]
    ):
        w = run.lines.aggregate(s=Sum('deduction_amount'))['s'] or Decimal('0')
        payroll_run_summaries.append(
            {
                'id': run.id,
                'periodStart': run.period_start.isoformat(),
                'periodEnd': run.period_end.isoformat(),
                'withholdings': float(w),
                'status': run.status,
            }
        )

    employees_out = []
    for emp in Employee.objects.filter(store=store).order_by('name'):
        employees_out.append(
            {
                'id': str(emp.id),
                'employeeId': f'EMP{emp.id:05d}',
                'name': emp.name,
                'email': emp.email or '',
                'phone': '',
                'department': emp.department or '',
                'designation': emp.role_label or '',
                'joiningDate': '',
                'salary': float(emp.monthly_salary or 0),
                'status': emp.status,
                'taxExemption': 0,
                'ntnNumber': '',
            }
        )

    product_mappings = []
    for p in Product.all_objects.filter(store=store).select_related('category').order_by('name')[:500]:
        cat = p.category.name if p.category else 'Uncategorized'
        product_mappings.append(
            {
                'id': str(p.id),
                'productCode': p.sku,
                'productName': p.name,
                'category': cat,
                'gstRate': float(p.gst_rate or 18),
                'salesTaxRate': float(p.sales_tax_rate or 0),
                'status': 'active',
            }
        )

    fbr_filings = []
    for rec in sales_tax_records:
        mi = rec['monthNumber']
        filing_date = date(year, mi, 15)
        due_date = date(year, mi, 20)
        amt = rec['totalTaxCollected']
        if amt <= 0:
            status = 'pending'
        elif due_date < now and rec['status'] != 'filed':
            status = 'overdue'
        elif rec['status'] == 'filed':
            status = 'filed'
        else:
            status = 'pending'
        fbr_filings.append(
            {
                'id': f'FBR-{year}-{mi:02d}',
                'filingType': 'Monthly Sales Tax Return',
                'month': rec['month'],
                'year': year,
                'amount': rec['totalTaxCollected'],
                'filingDate': filing_date.isoformat(),
                'dueDate': due_date.isoformat(),
                'status': status,
                'referenceNumber': f'FBR{year}{mi:02d}REF' if status == 'filed' else None,
            }
        )

    compliance_history = []
    for rec in sales_tax_records:
        if rec['totalTaxCollected'] <= 0:
            continue
        mi = rec['monthNumber']
        compliance_history.append(
            {
                'id': f'COMP-ST-{year}-{mi:02d}',
                'date': date(year, mi, 15).isoformat(),
                'complianceType': 'Monthly Sales Tax Filing',
                'description': f"Sales tax activity for {rec['month']} {year}",
                'status': 'compliant' if rec['status'] == 'filed' else 'under-review',
                'filingReference': f'FBR{year}{mi:02d}REF' if rec['status'] == 'filed' else None,
            }
        )
    for run in (
        PayrollRun.objects.filter(store=store, status=PayrollRun.STATUS_POSTED, period_end__year=year)
        .select_related('approved_by')
        .order_by('-period_end')[:24]
    ):
        comp_date = run.posted_at.date() if run.posted_at else run.period_end
        compliance_history.append(
            {
                'id': f'COMP-PR-{run.id}',
                'date': comp_date.isoformat(),
                'complianceType': 'Payroll Withholding Posted',
                'description': f"Payroll run {run.period_start} – {run.period_end} posted to GL",
                'status': 'compliant',
                'filingReference': f'PR-{run.id}',
            }
        )

    alerts = []
    if year >= now.year:
        for rec in sales_tax_records:
            if rec['status'] == 'pending' and rec['totalTaxCollected'] > 0:
                mi = rec['monthNumber']
                alerts.append(
                    {
                        'id': f'ALERT-ST-{rec["month"]}',
                        'title': f'Sales tax return — {rec["month"]} {year}',
                        'description': 'Review completed sales and file when due.',
                        'priority': 'high',
                        'date': date(year, mi, 1).isoformat(),
                        'status': 'active',
                        'type': 'deadline',
                    }
                )
                break

    audit_logs = []
    for run in (
        PayrollRun.objects.filter(store=store, period_end__year=year)
        .select_related('approved_by', 'submitted_by')
        .order_by('-posted_at', '-approved_at', '-id')[:40]
    ):
        if run.posted_at:
            user_label = run.approved_by.email if run.approved_by_id else 'system'
            audit_logs.append(
                {
                    'id': f'LOG-PR-{run.id}-posted',
                    'timestamp': timezone.localtime(run.posted_at).strftime('%Y-%m-%d %H:%M:%S'),
                    'user': user_label,
                    'action': 'Posted payroll run to GL',
                    'module': 'Payroll Tax',
                    'details': f'Run {run.period_start} – {run.period_end} (withholdings posted)',
                    'ipAddress': '—',
                }
            )
        if run.approved_at:
            user_label = run.approved_by.email if run.approved_by_id else 'system'
            audit_logs.append(
                {
                    'id': f'LOG-PR-{run.id}-approved',
                    'timestamp': timezone.localtime(run.approved_at).strftime('%Y-%m-%d %H:%M:%S'),
                    'user': user_label,
                    'action': 'Approved payroll run',
                    'module': 'Payroll Tax',
                    'details': f'Run {run.period_start} – {run.period_end}',
                    'ipAddress': '—',
                }
            )

    combined_tax = annual_tax + total_payroll_withheld
    annual_tax_summary = {
        'totalPayrollTax': float(total_payroll_withheld),
        'totalSalesTax': float(annual_tax),
        'totalEOBI': 0.0,
        'totalTaxCollected': float(combined_tax),
        'totalEmployees': len(employees_out),
        'totalPayrollProcessed': len(payroll_detail_rows),
        'taxableIncome': float(annual_subtotal),
        'taxDue': float(combined_tax),
        'effectiveRate': float(combined_tax / annual_sales) if annual_sales else 0.0,
    }

    return {
        'year': year,
        'annual': {
            'totalTaxCollected': float(combined_tax),
            'totalSales': float(annual_sales),
            'salesTaxCollected': float(annual_tax),
            'payrollWithholdings': float(total_payroll_withheld),
        },
        'annualTaxSummary': annual_tax_summary,
        'monthly': monthly_by_key,
        'alerts': alerts,
        'salesTaxRecords': sales_tax_records,
        'payrollRecords': payroll_detail_rows,
        'payrollRunSummaries': payroll_run_summaries,
        'complianceHistory': compliance_history,
        'fbrFilings': fbr_filings,
        'productTaxMappings': product_mappings,
        'auditLogs': audit_logs,
        'employees': employees_out,
    }
