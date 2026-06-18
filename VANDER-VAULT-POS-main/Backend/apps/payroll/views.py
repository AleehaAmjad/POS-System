from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounting.services import post_payroll_run, reverse_payroll_journal
from core.mixins import ModuleRbacMixin, StoreScopedViewSetMixin

from .models import PayrollRun
from .compat_serializers import payroll_run_compat_payload
from .serializers import PayrollRunSerializer, PayrollRunWriteSerializer
from .services import recalculate_payroll_run


class PayrollRunViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = PayrollRun.all_objects.all().prefetch_related('lines__employee')
    rbac_view_codename = 'payroll.view'
    rbac_manage_codename = 'payroll.manage'

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return PayrollRunWriteSerializer
        return PayrollRunSerializer

    def retrieve(self, request, *args, **kwargs):
        run = self.get_object()
        return Response(payroll_run_compat_payload(run))

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        year = request.query_params.get('year')
        if year:
            qs = qs.filter(period_start__year=int(year))
        rows = [payroll_run_compat_payload(r) for r in qs[:100]]
        return Response({'count': len(rows), 'results': rows})

    def destroy(self, request, *args, **kwargs):
        run = self.get_object()
        if run.status != PayrollRun.STATUS_DRAFT:
            return Response({'detail': 'Only draft runs can be deleted.'}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        run = self.get_object()
        if run.status != PayrollRun.STATUS_DRAFT:
            return Response({'detail': 'Only draft runs can be edited.'}, status=status.HTTP_400_BAD_REQUEST)
        return super().update(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def calculate(self, request, pk=None):
        run = self.get_object()
        try:
            n = recalculate_payroll_run(run)
        except ValueError as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)
        data = payroll_run_compat_payload(run)
        data['recalculatedLines'] = n
        return Response(data)

    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        with transaction.atomic():
            run = PayrollRun.objects.select_for_update().get(
                pk=self.kwargs['pk'], store_id=request.user.store_id
            )
            if run.status != PayrollRun.STATUS_DRAFT:
                return Response({'detail': 'Invalid status for submit.'}, status=status.HTTP_400_BAD_REQUEST)
            if not run.lines.exists():
                return Response({'detail': 'Calculate payroll before submit.'}, status=status.HTTP_400_BAD_REQUEST)
            run.status = PayrollRun.STATUS_SUBMITTED
            run.submitted_by = request.user
            run.submitted_at = timezone.now()
            run.save()
        return Response(PayrollRunSerializer(run).data)

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        with transaction.atomic():
            run = PayrollRun.objects.select_for_update().get(
                pk=self.kwargs['pk'], store_id=request.user.store_id
            )
            if run.status != PayrollRun.STATUS_SUBMITTED:
                return Response({'detail': 'Run must be submitted before approval.'}, status=status.HTTP_400_BAD_REQUEST)
            run.status = PayrollRun.STATUS_APPROVED
            run.approved_by = request.user
            run.approved_at = timezone.now()
            run.save()
        return Response(PayrollRunSerializer(run).data)

    @action(detail=True, methods=['post'])
    def post_gl(self, request, pk=None):
        with transaction.atomic():
            run = PayrollRun.objects.select_for_update().get(
                pk=self.kwargs['pk'], store_id=request.user.store_id
            )
            if run.status != PayrollRun.STATUS_APPROVED:
                return Response({'detail': 'Run must be approved before posting.'}, status=status.HTTP_400_BAD_REQUEST)
            entry = post_payroll_run(run)
            if entry is None:
                return Response({'detail': 'Nothing to post (zero gross or duplicate).'}, status=status.HTTP_400_BAD_REQUEST)
            run.journal_entry = entry
            run.status = PayrollRun.STATUS_POSTED
            run.posted_at = timezone.now()
            run.save()
        return Response(PayrollRunSerializer(run).data)

    @action(detail=True, methods=['post'])
    def reverse_gl(self, request, pk=None):
        with transaction.atomic():
            run = PayrollRun.objects.select_for_update().get(
                pk=self.kwargs['pk'], store_id=request.user.store_id
            )
            if run.status != PayrollRun.STATUS_POSTED:
                return Response({'detail': 'Only posted runs can be reversed.'}, status=status.HTTP_400_BAD_REQUEST)
            try:
                rev = reverse_payroll_journal(run)
            except ValueError as e:
                return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)
            if rev is None:
                return Response({'detail': 'Already reversed or duplicate reversal.'}, status=status.HTTP_400_BAD_REQUEST)
            run.reversing_journal_entry = rev
            run.status = PayrollRun.STATUS_REVERSED
            run.reversed_at = timezone.now()
            run.save()
        return Response(PayrollRunSerializer(run).data)
