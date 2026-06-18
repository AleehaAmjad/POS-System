from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from .models import (
    SYSTEM_ACCOUNT_CODES,
    Account,
    AccountingDocument,
    BankAccount,
    DocumentStatus,
    JournalEntry,
    JournalLine,
)
from .services import create_bank_account, post_accounting_document, post_manual_journal


class AccountSerializer(serializers.ModelSerializer):
    is_system = serializers.BooleanField(read_only=True)

    class Meta:
        model = Account
        fields = (
            'id',
            'code',
            'name',
            'account_type',
            'parent',
            'is_posting',
            'is_system',
            'created_at',
        )
        read_only_fields = ('id', 'is_system', 'created_at')

    def validate_code(self, value):
        instance = getattr(self, 'instance', None)
        if instance and instance.is_system and value != instance.code:
            raise serializers.ValidationError('System account codes cannot be changed.')
        if instance is None and value in SYSTEM_ACCOUNT_CODES:
            raise serializers.ValidationError('This code is reserved for system accounts.')
        return value.upper().strip()

    def validate(self, attrs):
        instance = getattr(self, 'instance', None)
        if instance and instance.is_system:
            if 'account_type' in attrs and attrs['account_type'] != instance.account_type:
                raise serializers.ValidationError('System account type cannot be changed.')
        return attrs


class JournalLineSerializer(serializers.ModelSerializer):
    account_code = serializers.CharField(source='account.code', read_only=True)
    account_name = serializers.CharField(source='account.name', read_only=True)

    class Meta:
        model = JournalLine
        fields = ('id', 'account', 'account_code', 'account_name', 'debit', 'credit', 'description')


class JournalEntrySerializer(serializers.ModelSerializer):
    lines = JournalLineSerializer(many=True, read_only=True)

    class Meta:
        model = JournalEntry
        fields = ('id', 'entry_date', 'memo', 'source_type', 'source_id', 'posted_at', 'lines')


class ManualJournalLineInputSerializer(serializers.Serializer):
    account = serializers.IntegerField()
    debit = serializers.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    credit = serializers.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    description = serializers.CharField(max_length=255, required=False, allow_blank=True)


class ManualJournalCreateSerializer(serializers.Serializer):
    entry_date = serializers.DateField()
    memo = serializers.CharField(max_length=500, allow_blank=True)
    lines = ManualJournalLineInputSerializer(many=True)

    def validate_lines(self, value):
        if len(value) < 2:
            raise serializers.ValidationError('At least two lines are required.')
        return value

    @transaction.atomic
    def create(self, validated_data):
        store = self.context['request'].user.store
        entry = post_manual_journal(
            store,
            validated_data['entry_date'],
            validated_data.get('memo', ''),
            validated_data['lines'],
        )
        return JournalEntry.all_objects.prefetch_related('lines__account').get(pk=entry.pk)


class BankAccountSerializer(serializers.ModelSerializer):
    gl_account_code = serializers.CharField(source='gl_account.code', read_only=True)

    class Meta:
        model = BankAccount
        fields = (
            'id',
            'name',
            'bank_name',
            'account_number',
            'routing_number',
            'gl_account',
            'gl_account_code',
            'is_active',
            'created_at',
        )
        read_only_fields = ('id', 'gl_account', 'gl_account_code', 'created_at')

    @transaction.atomic
    def create(self, validated_data):
        store = self.context['request'].user.store
        return create_bank_account(
            store,
            name=validated_data['name'],
            bank_name=validated_data.get('bank_name', ''),
            account_number=validated_data.get('account_number', ''),
            routing_number=validated_data.get('routing_number', ''),
        )


class AccountingDocumentSerializer(serializers.ModelSerializer):
    journal_entry_id = serializers.SerializerMethodField()

    class Meta:
        model = AccountingDocument
        fields = (
            'id',
            'doc_type',
            'reference',
            'doc_date',
            'party_name',
            'amount',
            'payment_method',
            'expense_category',
            'memo',
            'status',
            'from_bank',
            'to_bank',
            'instrument_type',
            'instrument_number',
            'due_date',
            'journal_entry_id',
            'created_at',
        )
        read_only_fields = ('id', 'journal_entry_id', 'created_at')

    def get_journal_entry_id(self, obj):
        return obj.journal_entry_id

    @transaction.atomic
    def create(self, validated_data):
        doc = super().create(validated_data)
        if doc.status == DocumentStatus.POSTED:
            post_accounting_document(doc)
            doc.refresh_from_db()
        return doc

    @transaction.atomic
    def update(self, instance, validated_data):
        if instance.journal_entry_id:
            if set(validated_data.keys()) <= {'status'} and validated_data.get('status') == DocumentStatus.CANCELLED:
                return super().update(instance, validated_data)
            raise serializers.ValidationError('Posted documents cannot be edited.')
        doc = super().update(instance, validated_data)
        if doc.status == DocumentStatus.POSTED:
            post_accounting_document(doc)
            doc.refresh_from_db()
        return doc
