"""Payroll API compatibility routes for enterprise HR UI."""

import csv
import io
from calendar import monthrange
from datetime import date

from django.http import HttpResponse
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.hr.models import Employee
from apps.rbac.permissions import RbacPermission
from apps.rbac.services import user_has_codename
from core.mixins import OrmTenantContextMixin

from .models import PayrollLine, PayrollRun
from .compat_serializers import payroll_run_compat_payload
from .serializers import PayrollRunSerializer
from .services import recalculate_payroll_run
from .views import PayrollRunViewSet


class PayrollDraftView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'payroll.view'

    def get(self, request):
        month = int(request.query_params.get('month', timezone.now().month))
        year = int(request.query_params.get('year', timezone.now().year))
        start = date(year, month, 1)
        end = date(year, month, monthrange(year, month)[1])
        run, _ = PayrollRun.objects.get_or_create(
            store=request.user.store,
            period_start=start,
            period_end=end,
            defaults={'status': PayrollRun.STATUS_DRAFT},
        )
        if run.status == PayrollRun.STATUS_DRAFT:
            recalculate_payroll_run(run)
        return Response(payroll_run_compat_payload(run))


class PayrollRunCreateCompat(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'payroll.manage'

    def post(self, request):
        month = int(request.data.get('month', timezone.now().month))
        year = int(request.data.get('year', timezone.now().year))
        start = date(year, month, 1)
        end = date(year, month, monthrange(year, month)[1])
        run, created = PayrollRun.objects.get_or_create(
            store=request.user.store,
            period_start=start,
            period_end=end,
            defaults={'status': PayrollRun.STATUS_DRAFT, 'notes': request.data.get('notes', '')},
        )
        if created or run.status == PayrollRun.STATUS_DRAFT:
            recalculate_payroll_run(run)
        return Response(
            payroll_run_compat_payload(run),
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class PayrollActionCompat(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'payroll.manage'

    def patch(self, request, pk, action):
        from django.db import transaction
        from apps.accounting.services import post_payroll_run

        with transaction.atomic():
            run = PayrollRun.objects.select_for_update().filter(pk=pk, store=request.user.store).first()
            if not run:
                return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
            if action == 'submit':
                if run.status != PayrollRun.STATUS_DRAFT:
                    return Response({'detail': 'Invalid status for submit.'}, status=status.HTTP_400_BAD_REQUEST)
                run.status = PayrollRun.STATUS_SUBMITTED
                run.submitted_by = request.user
                run.submitted_at = timezone.now()
            elif action == 'approve':
                if run.status != PayrollRun.STATUS_SUBMITTED:
                    return Response({'detail': 'Run must be submitted.'}, status=status.HTTP_400_BAD_REQUEST)
                run.status = PayrollRun.STATUS_APPROVED
                run.approved_by = request.user
                run.approved_at = timezone.now()
            elif action == 'mark-paid':
                if run.status != PayrollRun.STATUS_APPROVED:
                    return Response({'detail': 'Run must be approved.'}, status=status.HTTP_400_BAD_REQUEST)
                entry = post_payroll_run(run)
                if entry is None:
                    return Response({'detail': 'Nothing to post.'}, status=status.HTTP_400_BAD_REQUEST)
                run.journal_entry = entry
                run.status = PayrollRun.STATUS_POSTED
                run.posted_at = timezone.now()
            else:
                return Response({'detail': 'Unknown action.'}, status=status.HTTP_400_BAD_REQUEST)
            run.save()
        return Response(payroll_run_compat_payload(run))


class PayrollRecalculateCompat(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'payroll.manage'

    def post(self, request, pk):
        run = PayrollRun.objects.filter(pk=pk, store=request.user.store).first()
        if not run:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            n = recalculate_payroll_run(run)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        data = payroll_run_compat_payload(run)
        data['recalculatedLines'] = n
        return Response(data)


class PayslipListCompat(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'payroll.view'

    def get(self, request):
        lines = PayrollLine.objects.filter(run__store=request.user.store).select_related('employee', 'run')[:500]
        rows = []
        for line in lines:
            rows.append(
                {
                    'id': line.id,
                    'employee': line.employee_id,
                    'employee_name': line.employee.name,
                    'run_id': line.run_id,
                    'period_start': line.run.period_start.isoformat(),
                    'period_end': line.run.period_end.isoformat(),
                    'gross_amount': float(line.gross_amount),
                    'net_amount': float(line.net_amount),
                    'deduction_amount': float(line.deduction_amount),
                    'payslip': line.payslip_payload,
                }
            )
        return Response({'results': rows, 'count': len(rows)})


def _payslip_csv_rows(line: PayrollLine):
    payload = line.payslip_payload or {}
    components = payload.get('components') or {}
    totals = payload.get('totals') or {}
    emp = payload.get('employee') or {}
    period = payload.get('period') or {}
    return [
        ['Payslip'],
        ['Employee', emp.get('name', line.employee.name)],
        ['Employee ID', line.employee.emp_code],
        ['Period Start', period.get('start', line.run.period_start.isoformat())],
        ['Period End', period.get('end', line.run.period_end.isoformat())],
        [],
        ['Component', 'Amount'],
        ['Present Days', components.get('presentDays', '')],
        ['Regular Pay', components.get('regularPay', '')],
        ['Overtime Pay', components.get('overtimePay', '')],
        ['Allowances', components.get('allowances', '')],
        [],
        ['Gross', totals.get('gross', float(line.gross_amount))],
        ['Deductions', totals.get('deductions', float(line.deduction_amount))],
        ['Net Pay', totals.get('net', float(line.net_amount))],
    ]


class PayslipDownloadView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request, pk):
        line = PayrollLine.objects.filter(pk=pk, run__store=request.user.store).select_related('employee', 'run').first()
        if not line:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        emp_profile = Employee.objects.filter(store=request.user.store, user=request.user).first()
        is_hr = user_has_codename(request.user, 'payroll.view')
        if not is_hr:
            if not emp_profile or emp_profile.id != line.employee_id:
                return Response({'detail': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)
        buf = io.StringIO()
        writer = csv.writer(buf)
        for row in _payslip_csv_rows(line):
            writer.writerow(row)
        filename = f"payslip-{line.employee.emp_code}-{line.run.period_start:%Y-%m}.csv"
        response = HttpResponse(buf.getvalue(), content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response
