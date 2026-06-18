from django.db import models
from rest_framework import status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.rbac.permissions import RbacPermission
from core.mixins import ModuleRbacMixin, OrmTenantContextMixin, StoreScopedViewSetMixin

from .models import Account, AccountingDocument, BankAccount, JournalEntry
from .reports import (
    build_balance_sheet,
    build_cash_flow_summary,
    build_ledger,
    build_profit_loss,
    build_trial_balance,
    parse_period,
)
from .serializers import (
    AccountSerializer,
    AccountingDocumentSerializer,
    BankAccountSerializer,
    JournalEntrySerializer,
    ManualJournalCreateSerializer,
)
from .services import ensure_default_accounts


class AccountViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Account.all_objects.select_related('parent').all()
    serializer_class = AccountSerializer
    rbac_view_codename = 'accounting.view'
    rbac_manage_codename = 'accounting.manage'

    def get_queryset(self):
        qs = super().get_queryset()
        account_type = self.request.query_params.get('account_type')
        search = (self.request.query_params.get('search') or '').strip()
        if account_type:
            qs = qs.filter(account_type=account_type)
        if search:
            qs = qs.filter(models.Q(code__icontains=search) | models.Q(name__icontains=search))
        return qs

    def perform_destroy(self, instance):
        if instance.is_system:
            raise ValidationError('System accounts cannot be deleted.')
        if instance.children.exists():
            raise ValidationError('Remove child accounts first.')
        if instance.journal_lines.exists():
            raise ValidationError('Account has journal activity and cannot be deleted.')
        super().perform_destroy(instance)


class JournalEntryViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = JournalEntry.all_objects.prefetch_related('lines__account').all()
    serializer_class = JournalEntrySerializer
    rbac_view_codename = 'accounting.view'
    rbac_manage_codename = 'accounting.manage'
    http_method_names = ['get', 'post', 'head', 'options']

    def get_serializer_class(self):
        if self.action == 'create':
            return ManualJournalCreateSerializer
        return JournalEntrySerializer

    def get_queryset(self):
        qs = super().get_queryset()
        from_date = self.request.query_params.get('from')
        to_date = self.request.query_params.get('to')
        source_type = self.request.query_params.get('source_type')
        if from_date:
            qs = qs.filter(entry_date__gte=from_date)
        if to_date:
            qs = qs.filter(entry_date__lte=to_date)
        if source_type:
            qs = qs.filter(source_type=source_type)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        entry = serializer.save()
        return Response(JournalEntrySerializer(entry).data, status=status.HTTP_201_CREATED)


class BankAccountViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = BankAccount.all_objects.select_related('gl_account').all()
    serializer_class = BankAccountSerializer
    rbac_view_codename = 'accounting.view'
    rbac_manage_codename = 'accounting.manage'

    def perform_destroy(self, instance):
        if AccountingDocument.objects.filter(from_bank=instance).exists() or AccountingDocument.objects.filter(
            to_bank=instance
        ).exists():
            raise ValidationError('Bank account is linked to documents.')
        instance.is_active = False
        instance.save(update_fields=['is_active', 'updated_at'])


class AccountingDocumentViewSet(ModuleRbacMixin, StoreScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = AccountingDocument.all_objects.select_related('from_bank', 'to_bank', 'journal_entry').all()
    serializer_class = AccountingDocumentSerializer
    rbac_view_codename = 'accounting.view'
    rbac_manage_codename = 'accounting.manage'

    def get_queryset(self):
        qs = super().get_queryset()
        doc_type = self.request.query_params.get('doc_type')
        status_filter = self.request.query_params.get('status')
        from_date = self.request.query_params.get('from')
        to_date = self.request.query_params.get('to')
        if doc_type:
            qs = qs.filter(doc_type=doc_type)
        if status_filter:
            qs = qs.filter(status=status_filter)
        if from_date:
            qs = qs.filter(doc_date__gte=from_date)
        if to_date:
            qs = qs.filter(doc_date__lte=to_date)
        return qs


class TrialBalanceView(OrmTenantContextMixin, APIView):
    permission_classes = (IsAuthenticated, RbacPermission)
    rbac_permission = 'accounting.view'

    def get(self, request):
        ensure_default_accounts(request.user.store)
        from_date, to_date = parse_period(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )
        return Response(build_trial_balance(request.user.store_id, from_date, to_date))


class LedgerView(OrmTenantContextMixin, APIView):
    permission_classes = (IsAuthenticated, RbacPermission)
    rbac_permission = 'accounting.view'

    def get(self, request):
        account_id = request.query_params.get('account_id')
        if not account_id:
            return Response({'detail': 'account_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        from_date, to_date = parse_period(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )
        try:
            data = build_ledger(request.user.store_id, int(account_id), from_date, to_date)
        except Account.DoesNotExist:
            return Response({'detail': 'Account not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(data)


class ProfitLossView(OrmTenantContextMixin, APIView):
    permission_classes = (IsAuthenticated, RbacPermission)
    rbac_permission = 'accounting.view'

    def get(self, request):
        from_date, to_date = parse_period(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )
        return Response(build_profit_loss(request.user.store_id, from_date, to_date))


class BalanceSheetView(OrmTenantContextMixin, APIView):
    permission_classes = (IsAuthenticated, RbacPermission)
    rbac_permission = 'accounting.view'

    def get(self, request):
        from datetime import date

        _, to_date = parse_period(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )
        as_of_raw = request.query_params.get('as_of') or to_date.isoformat()
        try:
            as_of = date.fromisoformat(as_of_raw)
        except ValueError:
            as_of = to_date
        return Response(build_balance_sheet(request.user.store_id, as_of))


class CashFlowSummaryView(OrmTenantContextMixin, APIView):
    permission_classes = (IsAuthenticated, RbacPermission)
    rbac_permission = 'accounting.view'

    def get(self, request):
        from_date, to_date = parse_period(
            request.query_params.get('from'),
            request.query_params.get('to'),
        )
        return Response(build_cash_flow_summary(request.user.store_id, from_date, to_date))
