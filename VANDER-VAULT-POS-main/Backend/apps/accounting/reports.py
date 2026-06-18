"""Financial reports and ledger — derived from JournalLine only."""
from datetime import date
from decimal import Decimal

from django.db.models import Sum

from .models import Account, AccountType, JournalLine


def parse_period(from_raw: str | None, to_raw: str | None) -> tuple[date, date]:
    today = date.today()
    try:
        from_date = date.fromisoformat(from_raw) if from_raw else today.replace(day=1)
    except ValueError:
        from_date = today.replace(day=1)
    try:
        to_date = date.fromisoformat(to_raw) if to_raw else today
    except ValueError:
        to_date = today
    if from_date > to_date:
        from_date, to_date = to_date, from_date
    return from_date, to_date


def balance_delta(account_type: str, debit: Decimal, credit: Decimal) -> Decimal:
    d = debit or Decimal('0')
    c = credit or Decimal('0')
    if account_type in (AccountType.ASSET, AccountType.EXPENSE):
        return d - c
    return c - d


def _lines_qs(store_id: int, account_id: int, end_date: date, start_date: date | None = None):
    qs = JournalLine.objects.filter(
        entry__store_id=store_id,
        account_id=account_id,
        entry__entry_date__lte=end_date,
    ).select_related('entry', 'account')
    if start_date is not None:
        qs = qs.filter(entry__entry_date__gte=start_date)
    return qs.order_by('entry__entry_date', 'entry_id', 'id')


def account_balance_as_of(store_id: int, account_id: int, as_of: date, before: bool = False) -> Decimal:
    qs = JournalLine.objects.filter(entry__store_id=store_id, account_id=account_id)
    if before:
        qs = qs.filter(entry__entry_date__lt=as_of)
    else:
        qs = qs.filter(entry__entry_date__lte=as_of)
    account = Account.all_objects.get(pk=account_id, store_id=store_id)
    agg = qs.aggregate(d=Sum('debit'), c=Sum('credit'))
    return balance_delta(account.account_type, agg['d'], agg['c'])


def build_ledger(store_id: int, account_id: int, from_date: date, to_date: date) -> dict:
    account = Account.all_objects.get(pk=account_id, store_id=store_id)
    opening = account_balance_as_of(store_id, account_id, from_date, before=True)
    running = opening
    rows = []
    for line in _lines_qs(store_id, account_id, to_date, from_date):
        delta = balance_delta(account.account_type, line.debit, line.credit)
        running += delta
        rows.append(
            {
                'entry_id': line.entry_id,
                'entry_date': line.entry.entry_date.isoformat(),
                'memo': line.entry.memo,
                'source_type': line.entry.source_type,
                'source_id': line.entry.source_id,
                'description': line.description,
                'debit': float(line.debit),
                'credit': float(line.credit),
                'balance': float(running),
            }
        )
    closing = running
    return {
        'account': {
            'id': account.id,
            'code': account.code,
            'name': account.name,
            'account_type': account.account_type,
        },
        'from': from_date.isoformat(),
        'to': to_date.isoformat(),
        'opening_balance': float(opening),
        'closing_balance': float(closing),
        'rows': rows,
    }


def build_trial_balance(store_id: int, from_date: date, to_date: date) -> dict:
    rows_qs = (
        JournalLine.objects.filter(
            entry__store_id=store_id,
            entry__entry_date__gte=from_date,
            entry__entry_date__lte=to_date,
        )
        .values('account_id', 'account__code', 'account__name', 'account__account_type')
        .annotate(total_debit=Sum('debit'), total_credit=Sum('credit'))
        .order_by('account__code')
    )
    data = [
        {
            'account_id': r['account_id'],
            'code': r['account__code'],
            'name': r['account__name'],
            'account_type': r['account__account_type'],
            'debit': float(r['total_debit'] or 0),
            'credit': float(r['total_credit'] or 0),
            'net': float((r['total_debit'] or 0) - (r['total_credit'] or 0)),
        }
        for r in rows_qs
    ]
    total_debit = sum(r['debit'] for r in data)
    total_credit = sum(r['credit'] for r in data)
    return {
        'from': from_date.isoformat(),
        'to': to_date.isoformat(),
        'rows': data,
        'totals': {
            'debit': total_debit,
            'credit': total_credit,
            'balanced': abs(total_debit - total_credit) < 0.0001,
        },
    }


def _period_totals_by_type(store_id: int, from_date: date, to_date: date, account_type: str) -> Decimal:
    agg = JournalLine.objects.filter(
        entry__store_id=store_id,
        entry__entry_date__gte=from_date,
        entry__entry_date__lte=to_date,
        account__account_type=account_type,
    ).aggregate(d=Sum('debit'), c=Sum('credit'))
    return balance_delta(account_type, agg['d'], agg['c'])


def build_profit_loss(store_id: int, from_date: date, to_date: date) -> dict:
    revenue = _period_totals_by_type(store_id, from_date, to_date, AccountType.REVENUE)
    expenses = _period_totals_by_type(store_id, from_date, to_date, AccountType.EXPENSE)
    # Revenue normal balance is credit; balance_delta returns credit-debit (positive = revenue)
    # Expense normal balance is debit; balance_delta returns debit-credit (positive = expense)
    net_income = revenue - expenses
    return {
        'from': from_date.isoformat(),
        'to': to_date.isoformat(),
        'revenue': float(revenue),
        'expenses': float(expenses),
        'net_income': float(net_income),
    }


def build_balance_sheet(store_id: int, as_of: date) -> dict:
    sections = {'asset': [], 'liability': [], 'equity': []}
    totals = {'asset': Decimal('0'), 'liability': Decimal('0'), 'equity': Decimal('0')}
    for account in Account.all_objects.filter(store_id=store_id).order_by('code'):
        bal = account_balance_as_of(store_id, account.id, as_of, before=False)
        if bal == 0:
            continue
        row = {'code': account.code, 'name': account.name, 'balance': float(bal)}
        if account.account_type == AccountType.ASSET:
            sections['asset'].append(row)
            totals['asset'] += bal
        elif account.account_type == AccountType.LIABILITY:
            sections['liability'].append(row)
            totals['liability'] += bal
        elif account.account_type == AccountType.EQUITY:
            sections['equity'].append(row)
            totals['equity'] += bal
        elif account.account_type == AccountType.REVENUE:
            sections['equity'].append({**row, 'name': f'{account.name} (YTD revenue)'})
            totals['equity'] += bal
        elif account.account_type == AccountType.EXPENSE:
            sections['equity'].append({**row, 'name': f'{account.name} (YTD expense)'})
            totals['equity'] -= bal
    # Retained earnings placeholder: net P&L all-time through as_of
    year_start = as_of.replace(month=1, day=1)
    pnl = build_profit_loss(store_id, year_start, as_of)
    net = Decimal(str(pnl['net_income']))
    totals['equity'] += net
    return {
        'as_of': as_of.isoformat(),
        'sections': sections,
        'totals': {k: float(v) for k, v in totals.items()},
        'liabilities_plus_equity': float(totals['liability'] + totals['equity']),
    }


def build_cash_flow_summary(store_id: int, from_date: date, to_date: date) -> dict:
    from django.db.models import Q

    cash_codes = ('CASH', 'BANK')
    accounts = Account.all_objects.filter(store_id=store_id).filter(
        Q(code__in=cash_codes) | Q(code__startswith='BANK_')
    )
    inflows = Decimal('0')
    outflows = Decimal('0')
    for account in accounts:
        agg = JournalLine.objects.filter(
            entry__store_id=store_id,
            account=account,
            entry__entry_date__gte=from_date,
            entry__entry_date__lte=to_date,
        ).aggregate(d=Sum('debit'), c=Sum('credit'))
        inflows += agg['d'] or Decimal('0')
        outflows += agg['c'] or Decimal('0')
    net = inflows - outflows
    return {
        'from': from_date.isoformat(),
        'to': to_date.isoformat(),
        'cash_inflows': float(inflows),
        'cash_outflows': float(outflows),
        'net_cash_change': float(net),
    }
