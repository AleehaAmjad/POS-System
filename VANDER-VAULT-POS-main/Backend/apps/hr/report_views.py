"""HR report generation, persistence, and download."""

import csv
import io
from calendar import monthrange
from datetime import date

from django.http import HttpResponse
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payroll.compat_serializers import payroll_run_compat_payload
from apps.payroll.models import PayrollLine, PayrollRun
from apps.payroll.services import recalculate_payroll_run
from apps.rbac.permissions import RbacPermission
from core.mixins import OrmTenantContextMixin

from .attendance_compat_views import sync_leave_balances_for_store
from .models import AttendanceRecord, Employee, HRReportRecord, LeaveBalance


def _rows_to_csv(rows):
    buf = io.StringIO()
    writer = csv.writer(buf)
    for row in rows:
        writer.writerow(row)
    return buf.getvalue()


def _build_report_rows(report_type, store, month, year):
    if report_type in ('payroll', 'taxded'):
        start = date(year, month, 1)
        end = date(year, month, monthrange(year, month)[1])
        run, _ = PayrollRun.objects.get_or_create(
            store=store,
            period_start=start,
            period_end=end,
            defaults={'status': PayrollRun.STATUS_DRAFT},
        )
        if run.status == PayrollRun.STATUS_DRAFT:
            recalculate_payroll_run(run)
        payload = payroll_run_compat_payload(run)
        entries = payload.get('entries') or []
        if report_type == 'payroll':
            rows = [
                ['emp_code', 'employee', 'department', 'basic', 'gross', 'deductions', 'income_tax', 'eobi', 'net'],
            ]
            for e in entries:
                rows.append(
                    [
                        e.get('emp_code', ''),
                        e.get('employee_name', ''),
                        e.get('department_name', ''),
                        e.get('basic_salary', 0),
                        e.get('gross_salary', 0),
                        e.get('total_deductions', 0),
                        e.get('income_tax', 0),
                        e.get('eobi', 0),
                        e.get('net_salary', 0),
                    ]
                )
            title = f'Monthly Payroll Report {month}/{year}'
        else:
            rows = [
                ['emp_code', 'employee', 'gross_salary', 'income_tax', 'eobi', 'total_deductions', 'net_salary'],
            ]
            for e in entries:
                rows.append(
                    [
                        e.get('emp_code', ''),
                        e.get('employee_name', ''),
                        e.get('gross_salary', 0),
                        e.get('income_tax', 0),
                        e.get('eobi', 0),
                        e.get('total_deductions', 0),
                        e.get('net_salary', 0),
                    ]
                )
            title = f'Tax Deductions Report {month}/{year}'
        return title, rows

    if report_type == 'attendance':
        logs = AttendanceRecord.objects.filter(
            store=store, work_date__month=month, work_date__year=year
        ).select_related('employee')
        rows = [['emp_code', 'employee', 'date', 'status', 'check_in', 'check_out']]
        for log in logs:
            rows.append(
                [
                    log.employee.emp_code,
                    log.employee.name,
                    log.work_date.isoformat(),
                    log.status,
                    log.check_in.isoformat() if log.check_in else '',
                    log.check_out.isoformat() if log.check_out else '',
                ]
            )
        return f'Attendance Summary {month}/{year}', rows

    if report_type == 'leave':
        sync_leave_balances_for_store(store, year)
        balances = LeaveBalance.objects.filter(store=store, year=year).select_related('employee', 'leave_type')
        rows = [['employee', 'leave_type', 'year', 'allocated', 'used', 'remaining']]
        for b in balances:
            rows.append([b.employee.name, b.leave_type.name, b.year, b.allocated, b.used, b.remaining])
        return f'Leave Balance Report {year}', rows

    if report_type == 'headcount':
        emps = Employee.objects.filter(store=store, status='active')
        counts = {}
        for e in emps:
            dept = e.department or 'Unassigned'
            counts[dept] = counts.get(dept, 0) + 1
        rows = [['department', 'active_employees'], *sorted(counts.items())]
        return f'Department Headcount {month}/{year}', rows

    if report_type == 'joiners':
        emps = Employee.objects.filter(store=store, joining_date__month=month, joining_date__year=year)
        rows = [['emp_code', 'full_name', 'department', 'designation', 'joining_date', 'gross_salary']]
        for e in emps:
            gross = e.monthly_salary or ''
            rows.append([e.emp_code, e.name, e.department, e.role_label, e.joining_date, gross])
        return f'New Joiners {month}/{year}', rows

    raise ValueError(f'Unknown report type: {report_type}')


class HRReportListView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def get(self, request):
        qs = HRReportRecord.objects.filter(store=request.user.store).order_by('-created_at')[:100]
        rows = [
            {
                'id': r.id,
                'report_type': r.report_type,
                'title': r.title,
                'period_month': r.period_month,
                'period_year': r.period_year,
                'file_format': r.file_format,
                'created_at': r.created_at.isoformat() if r.created_at else None,
            }
            for r in qs
        ]
        return Response({'results': rows, 'count': len(rows)})


class HRReportGenerateView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def post(self, request):
        report_type = request.data.get('report_type')
        month = int(request.data.get('month', timezone.now().month))
        year = int(request.data.get('year', timezone.now().year))
        valid = {c[0] for c in HRReportRecord.REPORT_TYPES}
        if report_type not in valid:
            return Response({'detail': 'Invalid report_type.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            title, rows = _build_report_rows(report_type, request.user.store, month, year)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        content = _rows_to_csv(rows)
        record = HRReportRecord.objects.create(
            store=request.user.store,
            report_type=report_type,
            title=title,
            period_month=month if report_type != 'leave' else None,
            period_year=year,
            content=content,
            generated_by=request.user,
        )
        return Response(
            {
                'id': record.id,
                'title': record.title,
                'report_type': record.report_type,
                'period_month': record.period_month,
                'period_year': record.period_year,
                'download_url': f'/api/hr/reports/{record.id}/download/',
            },
            status=status.HTTP_201_CREATED,
        )


class HRReportDownloadView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'hr.view'

    def get(self, request, pk):
        record = HRReportRecord.objects.filter(pk=pk, store=request.user.store).first()
        if not record:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        filename = f"{record.report_type}-{record.period_year}"
        if record.period_month:
            filename += f"-{record.period_month}"
        filename += '.csv'
        response = HttpResponse(record.content, content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response
