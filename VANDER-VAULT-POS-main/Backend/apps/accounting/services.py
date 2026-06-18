import uuid
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.accounting.models import (
    Account,
    AccountType,
    AccountingDocument,
    BankAccount,
    DocumentStatus,
    DocumentType,
    JournalEntry,
    JournalLine,
    PaymentMethod,
    journal_entry_balanced,
)
from apps.users.models import Store

DEFAULT_ACCOUNTS = [
    ('CASH', 'Cash on Hand', AccountType.ASSET),
    ('AR', 'Accounts Receivable', AccountType.ASSET),
    ('BANK', 'Bank — Operating', AccountType.ASSET),
    ('INVENTORY', 'Inventory', AccountType.ASSET),
    ('INPUT_TAX', 'Input Tax Recoverable', AccountType.ASSET),
    ('INSTRUMENT_CLEARING', 'Instruments Clearing', AccountType.ASSET),
    ('AP', 'Accounts Payable', AccountType.LIABILITY),
    ('OUTPUT_TAX', 'Sales Tax Payable', AccountType.LIABILITY),
    ('PAYROLL_PAYABLE', 'Payroll Payable', AccountType.LIABILITY),
    ('PAYROLL_WITHHOLDING', 'Payroll Withholdings', AccountType.LIABILITY),
    ('CUSTOMER_CREDITS', 'Customer Credits', AccountType.LIABILITY),
    ('VENDOR_ADJUSTMENTS', 'Vendor Adjustments', AccountType.LIABILITY),
    ('EQUITY_OPENING', 'Opening Equity', AccountType.EQUITY),
    ('REVENUE_SALES', 'Sales Revenue', AccountType.REVENUE),
    ('OTHER_INCOME', 'Other Income', AccountType.REVENUE),
    ('COGS', 'Cost of Goods Sold', AccountType.EXPENSE),
    ('PAYROLL_EXPENSE', 'Payroll Expense', AccountType.EXPENSE),
    ('EXPENSE_GENERAL', 'General Expenses', AccountType.EXPENSE),
]


def ensure_default_accounts(store: Store):
    for code, name, atype in DEFAULT_ACCOUNTS:
        Account.all_objects.get_or_create(
            store=store,
            code=code,
            defaults={'name': name, 'account_type': atype, 'is_posting': True},
        )


def _acct(store_id: int, code: str) -> Account:
    return Account.all_objects.get(store_id=store_id, code=code)


def _sale_cogs_total(sale) -> Decimal:
    total = Decimal('0')
    for item in sale.items.select_related('product').all():
        p = item.product
        unit_cost = p.unit_cost or Decimal('0')
        if unit_cost <= 0:
            unit_cost = (item.price_at_sale or Decimal('0')) * Decimal('0.6')
        total += Decimal(item.quantity) * unit_cost
    return total.quantize(Decimal('0.01'))


@transaction.atomic
def post_sale(sale) -> JournalEntry | None:
    """Cash sale: revenue + tax + optional COGS/inventory at cost."""
    from apps.sales.models import Sale

    if not isinstance(sale, Sale):
        return None
    sid = sale.store_id
    if JournalEntry.all_objects.filter(store_id=sid, source_type='sale', source_id=str(sale.id)).exists():
        return None
    ensure_default_accounts(sale.store)
    cash = _acct(sid, 'CASH')
    revenue = _acct(sid, 'REVENUE_SALES')
    tax_l = _acct(sid, 'OUTPUT_TAX')
    entry = JournalEntry.all_objects.create(
        store_id=sid,
        entry_date=sale.created_at.date(),
        memo=f'Sale #{sale.id}',
        source_type='sale',
        source_id=str(sale.id),
    )
    total = sale.total_amount or Decimal('0')
    sub = sale.subtotal_amount or Decimal('0')
    tax = sale.tax_amount or Decimal('0')
    JournalLine.objects.create(entry=entry, account=cash, debit=total, credit=Decimal('0'))
    JournalLine.objects.create(entry=entry, account=revenue, debit=Decimal('0'), credit=sub)
    JournalLine.objects.create(entry=entry, account=tax_l, debit=Decimal('0'), credit=tax)
    cogs = _sale_cogs_total(sale)
    if cogs > 0:
        cogs_a = _acct(sid, 'COGS')
        inv = _acct(sid, 'INVENTORY')
        JournalLine.objects.create(entry=entry, account=cogs_a, debit=cogs, credit=Decimal('0'))
        JournalLine.objects.create(entry=entry, account=inv, debit=Decimal('0'), credit=cogs)
    if not journal_entry_balanced(entry):
        raise ValueError('Unbalanced journal entry for sale')
    return entry


@transaction.atomic
def post_purchase_receipt(po) -> JournalEntry | None:
    """GRN-style posting when PO is marked received."""
    from apps.procurement.models import PurchaseOrder

    if not isinstance(po, PurchaseOrder):
        return None
    sid = po.store_id
    if JournalEntry.all_objects.filter(store_id=sid, source_type='purchase_receipt', source_id=str(po.id)).exists():
        return None
    ensure_default_accounts(po.store)
    inv = _acct(sid, 'INVENTORY')
    ap = _acct(sid, 'AP')
    amt = po.total_amount or Decimal('0')
    entry = JournalEntry.all_objects.create(
        store_id=sid,
        entry_date=po.order_date,
        memo=f'PO received {po.po_number}',
        source_type='purchase_receipt',
        source_id=str(po.id),
    )
    JournalLine.objects.create(entry=entry, account=inv, debit=amt, credit=Decimal('0'))
    JournalLine.objects.create(entry=entry, account=ap, debit=Decimal('0'), credit=amt)
    if not journal_entry_balanced(entry):
        raise ValueError('Unbalanced journal entry for purchase')
    return entry


@transaction.atomic
def post_production_completion(order) -> JournalEntry | None:
    """Capitalize finished goods at standard cost (Dr Inventory, Cr COGS)."""
    from apps.manufacturing.models import ProductionOrder

    if not isinstance(order, ProductionOrder):
        return None
    sid = order.store_id
    if JournalEntry.all_objects.filter(
        store_id=sid, source_type='production_complete', source_id=str(order.id)
    ).exists():
        return None
    amt = (order.quantity or 0) * (order.standard_cost_per_unit or Decimal('0'))
    amt = Decimal(amt).quantize(Decimal('0.01'))
    if amt <= 0:
        return None
    ensure_default_accounts(order.store)
    inv = _acct(sid, 'INVENTORY')
    cogs = _acct(sid, 'COGS')
    entry = JournalEntry.all_objects.create(
        store_id=sid,
        entry_date=timezone.now().date(),
        memo=f'Production complete {order.code}',
        source_type='production_complete',
        source_id=str(order.id),
    )
    JournalLine.objects.create(entry=entry, account=inv, debit=amt, credit=Decimal('0'))
    JournalLine.objects.create(entry=entry, account=cogs, debit=Decimal('0'), credit=amt)
    if not journal_entry_balanced(entry):
        raise ValueError('Unbalanced journal entry for production')
    return entry


@transaction.atomic
def post_payroll_run(run) -> JournalEntry | None:
    """Post approved payroll: Dr expense (gross), Cr payable (net), Cr withholdings."""
    from apps.payroll.models import PayrollRun
    from apps.payroll.services import payroll_run_totals

    if not isinstance(run, PayrollRun):
        return None
    sid = run.store_id
    if JournalEntry.all_objects.filter(store_id=sid, source_type='payroll_run', source_id=str(run.id)).exists():
        return None
    gross, net, ded = payroll_run_totals(run)
    if gross <= 0:
        return None
    ensure_default_accounts(run.store)
    exp = _acct(sid, 'PAYROLL_EXPENSE')
    pay = _acct(sid, 'PAYROLL_PAYABLE')
    wh = _acct(sid, 'PAYROLL_WITHHOLDING')
    entry = JournalEntry.all_objects.create(
        store_id=sid,
        entry_date=timezone.now().date(),
        memo=f'Payroll run {run.period_start}–{run.period_end}',
        source_type='payroll_run',
        source_id=str(run.id),
    )
    JournalLine.objects.create(entry=entry, account=exp, debit=gross, credit=Decimal('0'))
    JournalLine.objects.create(entry=entry, account=pay, debit=Decimal('0'), credit=net)
    JournalLine.objects.create(entry=entry, account=wh, debit=Decimal('0'), credit=ded)
    if not journal_entry_balanced(entry):
        raise ValueError('Unbalanced payroll journal')
    return entry


@transaction.atomic
def reverse_payroll_journal(run) -> JournalEntry | None:
    """Reverse a posted payroll GL entry (same amounts, flipped debits/credits)."""
    from apps.payroll.models import PayrollRun
    from apps.payroll.services import payroll_run_totals

    if not isinstance(run, PayrollRun) or not run.journal_entry_id:
        raise ValueError('Nothing to reverse')
    if run.status != PayrollRun.STATUS_POSTED:
        raise ValueError('Run must be posted before reversal.')
    sid = run.store_id
    if JournalEntry.all_objects.filter(store_id=sid, source_type='payroll_run_rev', source_id=str(run.id)).exists():
        return None
    gross, net, ded = payroll_run_totals(run)
    ensure_default_accounts(run.store)
    exp = _acct(sid, 'PAYROLL_EXPENSE')
    pay = _acct(sid, 'PAYROLL_PAYABLE')
    wh = _acct(sid, 'PAYROLL_WITHHOLDING')
    entry = JournalEntry.all_objects.create(
        store_id=sid,
        entry_date=timezone.now().date(),
        memo=f'Reversal payroll run {run.id}',
        source_type='payroll_run_rev',
        source_id=str(run.id),
    )
    JournalLine.objects.create(entry=entry, account=exp, debit=Decimal('0'), credit=gross)
    JournalLine.objects.create(entry=entry, account=pay, debit=net, credit=Decimal('0'))
    JournalLine.objects.create(entry=entry, account=wh, debit=ded, credit=Decimal('0'))
    if not journal_entry_balanced(entry):
        raise ValueError('Unbalanced payroll reversal')
    return entry


@transaction.atomic
def post_payroll_stub(store: Store, amount: Decimal, memo: str = 'Payroll accrual') -> JournalEntry:
    """Minimal payroll accrual: expense = liability for the same amount."""
    ensure_default_accounts(store)
    exp = _acct(store.id, 'PAYROLL_EXPENSE')
    pay = _acct(store.id, 'PAYROLL_PAYABLE')
    uid = str(uuid.uuid4())[:64]
    entry = JournalEntry.all_objects.create(
        store=store,
        entry_date=timezone.now().date(),
        memo=memo,
        source_type='payroll',
        source_id=uid,
    )
    JournalLine.objects.create(entry=entry, account=exp, debit=amount, credit=Decimal('0'))
    JournalLine.objects.create(entry=entry, account=pay, debit=Decimal('0'), credit=amount)
    if not journal_entry_balanced(entry):
        raise ValueError('Unbalanced payroll entry')
    return entry


def _create_entry(store_id: int, entry_date, memo: str, source_type: str, source_id: str) -> JournalEntry:
    return JournalEntry.all_objects.create(
        store_id=store_id,
        entry_date=entry_date,
        memo=memo,
        source_type=source_type,
        source_id=source_id,
    )


def _add_line(entry: JournalEntry, account: Account, debit: Decimal, credit: Decimal, description: str = '') -> None:
    JournalLine.objects.create(
        entry=entry,
        account=account,
        debit=debit.quantize(Decimal('0.01')),
        credit=credit.quantize(Decimal('0.01')),
        description=description,
    )


def _payment_account(store_id: int, doc: AccountingDocument) -> Account:
    if doc.payment_method == PaymentMethod.CASH:
        return _acct(store_id, 'CASH')
    if doc.to_bank_id:
        return doc.to_bank.gl_account
    if doc.from_bank_id:
        return doc.from_bank.gl_account
    return _acct(store_id, 'BANK')


@transaction.atomic
def post_manual_journal(
    store: Store,
    entry_date,
    memo: str,
    lines: list[dict],
) -> JournalEntry:
    """Balanced manual / general journal entry."""
    ensure_default_accounts(store)
    total_d = Decimal('0')
    total_c = Decimal('0')
    for row in lines:
        total_d += Decimal(str(row.get('debit') or 0))
        total_c += Decimal(str(row.get('credit') or 0))
    if total_d != total_c or total_d <= 0:
        raise ValueError('Journal lines must balance and have non-zero totals.')
    uid = str(uuid.uuid4())[:64]
    entry = _create_entry(store.id, entry_date, memo, 'general', uid)
    for row in lines:
        account = Account.all_objects.get(pk=row['account'], store_id=store.id)
        _add_line(
            entry,
            account,
            Decimal(str(row.get('debit') or 0)),
            Decimal(str(row.get('credit') or 0)),
            row.get('description', ''),
        )
    if not journal_entry_balanced(entry):
        raise ValueError('Unbalanced journal entry')
    return entry


@transaction.atomic
def post_accounting_document(doc: AccountingDocument) -> JournalEntry | None:
    """Post a business document to the general ledger."""
    if doc.status != DocumentStatus.POSTED:
        return None
    if doc.journal_entry_id:
        return doc.journal_entry
    sid = doc.store_id
    source_type = f'acct_{doc.doc_type}'
    source_id = str(doc.id)
    if JournalEntry.all_objects.filter(store_id=sid, source_type=source_type, source_id=source_id).exists():
        entry = JournalEntry.all_objects.filter(store_id=sid, source_type=source_type, source_id=source_id).first()
        doc.journal_entry = entry
        doc.save(update_fields=['journal_entry_id', 'updated_at'])
        return entry
    ensure_default_accounts(doc.store)
    amt = Decimal(doc.amount or 0).quantize(Decimal('0.01'))
    if amt <= 0:
        raise ValueError('Amount must be greater than zero.')
    entry = _create_entry(sid, doc.doc_date, doc.memo or doc.reference, source_type, source_id)
    cash = _acct(sid, 'CASH')
    bank = _acct(sid, 'BANK')
    expense = _acct(sid, 'EXPENSE_GENERAL')
    revenue = _acct(sid, 'REVENUE_SALES')
    other_income = _acct(sid, 'OTHER_INCOME')
    ap = _acct(sid, 'AP')

    if doc.doc_type == DocumentType.EXPENSE:
        pay = _payment_account(sid, doc)
        _add_line(entry, expense, amt, Decimal('0'), doc.expense_category or 'Expense')
        _add_line(entry, pay, Decimal('0'), amt)
    elif doc.doc_type == DocumentType.BANK_DEPOSIT:
        dest = doc.to_bank.gl_account if doc.to_bank_id else bank
        _add_line(entry, dest, amt, Decimal('0'))
        _add_line(entry, cash, Decimal('0'), amt)
    elif doc.doc_type == DocumentType.CREDIT_NOTE:
        _add_line(entry, revenue, amt, Decimal('0'), 'Credit note')
        _add_line(entry, cash, Decimal('0'), amt)
    elif doc.doc_type == DocumentType.DEBIT_NOTE:
        inv = _acct(sid, 'INVENTORY')
        _add_line(entry, inv, amt, Decimal('0'))
        _add_line(entry, ap, Decimal('0'), amt)
    elif doc.doc_type == DocumentType.FUND_TRANSFER:
        if not doc.from_bank_id or not doc.to_bank_id:
            raise ValueError('Fund transfer requires from and to bank accounts.')
        _add_line(entry, doc.to_bank.gl_account, amt, Decimal('0'))
        _add_line(entry, doc.from_bank.gl_account, Decimal('0'), amt)
    elif doc.doc_type == DocumentType.OTHER_COLLECTION:
        pay = _payment_account(sid, doc)
        _add_line(entry, pay, amt, Decimal('0'))
        _add_line(entry, other_income, Decimal('0'), amt)
    elif doc.doc_type == DocumentType.OTHER_PAYMENT:
        pay = _payment_account(sid, doc)
        _add_line(entry, expense, amt, Decimal('0'))
        _add_line(entry, pay, Decimal('0'), amt)
    elif doc.doc_type == DocumentType.INSTRUMENT:
        clearing = _acct(sid, 'INSTRUMENT_CLEARING')
        _add_line(entry, clearing, amt, Decimal('0'))
        _add_line(entry, other_income, Decimal('0'), amt)
    elif doc.doc_type == DocumentType.OTHER_CONTACT_SETTLEMENT:
        pay = _payment_account(sid, doc)
        _add_line(entry, ap, amt, Decimal('0'))
        _add_line(entry, pay, Decimal('0'), amt)
    else:
        raise ValueError(f'Unsupported document type: {doc.doc_type}')

    if not journal_entry_balanced(entry):
        raise ValueError('Unbalanced document journal')
    doc.journal_entry = entry
    doc.save(update_fields=['journal_entry_id', 'updated_at'])
    return entry


@transaction.atomic
def create_bank_account(
    store: Store,
    name: str,
    bank_name: str = '',
    account_number: str = '',
    routing_number: str = '',
) -> BankAccount:
    ensure_default_accounts(store)
    suffix = str(uuid.uuid4())[:8].upper()
    code = f'BANK_{suffix}'
    try:
        parent = _acct(store.id, 'BANK')
    except Account.DoesNotExist:
        parent = None
    gl = Account.all_objects.create(
        store=store,
        code=code,
        name=name or 'Bank Account',
        account_type=AccountType.ASSET,
        parent=parent,
        is_posting=True,
    )
    return BankAccount.all_objects.create(
        store=store,
        name=name,
        bank_name=bank_name,
        account_number=account_number,
        routing_number=routing_number,
        gl_account=gl,
    )
