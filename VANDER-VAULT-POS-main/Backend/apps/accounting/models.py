from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Sum

from core.mixins import TenantModel


class AccountType(models.TextChoices):
    ASSET = 'asset', 'Asset'
    LIABILITY = 'liability', 'Liability'
    EQUITY = 'equity', 'Equity'
    REVENUE = 'revenue', 'Revenue'
    EXPENSE = 'expense', 'Expense'


# Seeded on store bootstrap; protected from delete in API layer.
SYSTEM_ACCOUNT_CODES = frozenset(
    {
        'CASH',
        'AR',
        'BANK',
        'INVENTORY',
        'INPUT_TAX',
        'INSTRUMENT_CLEARING',
        'AP',
        'OUTPUT_TAX',
        'PAYROLL_PAYABLE',
        'PAYROLL_WITHHOLDING',
        'CUSTOMER_CREDITS',
        'VENDOR_ADJUSTMENTS',
        'EQUITY_OPENING',
        'REVENUE_SALES',
        'OTHER_INCOME',
        'COGS',
        'PAYROLL_EXPENSE',
        'EXPENSE_GENERAL',
    }
)


class Account(TenantModel):
    code = models.CharField(max_length=32)
    name = models.CharField(max_length=200)
    account_type = models.CharField(max_length=20, choices=AccountType.choices)
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.PROTECT, related_name='children')
    is_posting = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['store', 'code'], name='uniq_account_code_per_store'),
        ]
        ordering = ['code']

    @property
    def is_system(self) -> bool:
        return self.code in SYSTEM_ACCOUNT_CODES

    def __str__(self):
        return f'{self.code} {self.name}'


class JournalEntry(TenantModel):
    entry_date = models.DateField(db_index=True)
    memo = models.CharField(max_length=500, blank=True)
    source_type = models.CharField(max_length=40, blank=True)
    source_id = models.CharField(max_length=64, blank=True)
    posted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-posted_at']


class JournalLine(models.Model):
    entry = models.ForeignKey(JournalEntry, on_delete=models.CASCADE, related_name='lines')
    account = models.ForeignKey(Account, on_delete=models.PROTECT, related_name='journal_lines')
    debit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    credit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    description = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ['id']

    def clean(self):
        if (self.debit > 0 and self.credit > 0) or (self.debit == 0 and self.credit == 0):
            raise ValidationError('Line must have either debit or credit, not both.')

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)


def journal_entry_balanced(entry: JournalEntry) -> bool:
    agg = entry.lines.aggregate(d=Sum('debit'), c=Sum('credit'))
    d = agg['d'] or Decimal('0')
    c = agg['c'] or Decimal('0')
    return d == c


class BankAccount(TenantModel):
    name = models.CharField(max_length=200)
    bank_name = models.CharField(max_length=200, blank=True)
    account_number = models.CharField(max_length=64, blank=True)
    routing_number = models.CharField(max_length=64, blank=True)
    gl_account = models.ForeignKey(
        Account,
        on_delete=models.PROTECT,
        related_name='bank_accounts',
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class DocumentType(models.TextChoices):
    EXPENSE = 'expense', 'Expense'
    BANK_DEPOSIT = 'bank_deposit', 'Bank Deposit'
    CREDIT_NOTE = 'credit_note', 'Credit Note'
    DEBIT_NOTE = 'debit_note', 'Debit Note'
    FUND_TRANSFER = 'fund_transfer', 'Fund Transfer'
    OTHER_COLLECTION = 'other_collection', 'Other Collection'
    OTHER_PAYMENT = 'other_payment', 'Other Payment'
    INSTRUMENT = 'instrument', 'Instrument'
    OTHER_CONTACT_SETTLEMENT = 'other_contact_settlement', 'Other Contact Settlement'


class DocumentStatus(models.TextChoices):
    DRAFT = 'draft', 'Draft'
    POSTED = 'posted', 'Posted'
    CANCELLED = 'cancelled', 'Cancelled'


class PaymentMethod(models.TextChoices):
    CASH = 'cash', 'Cash'
    BANK_TRANSFER = 'bank_transfer', 'Bank Transfer'
    CARD = 'card', 'Card'
    CHEQUE = 'cheque', 'Cheque'


class InstrumentType(models.TextChoices):
    CHEQUE = 'cheque', 'Cheque'
    DD = 'dd', 'Demand Draft'
    PROMISSORY = 'promissory', 'Promissory Note'


class AccountingDocument(TenantModel):
    doc_type = models.CharField(max_length=40, choices=DocumentType.choices)
    reference = models.CharField(max_length=64)
    doc_date = models.DateField()
    party_name = models.CharField(max_length=200, blank=True)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    payment_method = models.CharField(
        max_length=20,
        choices=PaymentMethod.choices,
        default=PaymentMethod.CASH,
    )
    expense_category = models.CharField(max_length=100, blank=True)
    memo = models.CharField(max_length=500, blank=True)
    status = models.CharField(max_length=20, choices=DocumentStatus.choices, default=DocumentStatus.POSTED)
    from_bank = models.ForeignKey(
        BankAccount,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='documents_from',
    )
    to_bank = models.ForeignKey(
        BankAccount,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='documents_to',
    )
    instrument_type = models.CharField(max_length=20, choices=InstrumentType.choices, blank=True)
    instrument_number = models.CharField(max_length=64, blank=True)
    due_date = models.DateField(null=True, blank=True)
    journal_entry = models.ForeignKey(
        JournalEntry,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='documents',
    )

    class Meta:
        ordering = ['-doc_date', '-id']
        constraints = [
            models.UniqueConstraint(
                fields=['store', 'doc_type', 'reference'],
                name='uniq_acct_doc_ref_per_store',
            ),
        ]

    def __str__(self):
        return f'{self.doc_type} {self.reference}'
