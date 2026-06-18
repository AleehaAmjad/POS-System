import axios from 'axios';
import apiClient from '@/api/apiClient';

export type AccountRow = {
  id: number;
  code: string;
  name: string;
  account_type: string;
  parent: number | null;
  is_posting: boolean;
  is_system?: boolean;
  created_at: string;
};

export type AccountPayload = {
  code: string;
  name: string;
  account_type: string;
  parent?: number | null;
  is_posting?: boolean;
};

export type JournalLineRow = {
  id: number;
  account: number;
  account_code: string;
  account_name?: string;
  debit: string;
  credit: string;
  description: string;
};

export type JournalEntryRow = {
  id: number;
  entry_date: string;
  memo: string;
  source_type: string;
  source_id: string;
  posted_at: string;
  lines: JournalLineRow[];
};

export type ManualJournalLineInput = {
  account: number;
  debit: string;
  credit: string;
  description?: string;
};

export type ManualJournalPayload = {
  entry_date: string;
  memo: string;
  lines: ManualJournalLineInput[];
};

export type DocumentType =
  | 'expense'
  | 'bank_deposit'
  | 'credit_note'
  | 'debit_note'
  | 'fund_transfer'
  | 'other_collection'
  | 'other_payment'
  | 'instrument'
  | 'other_contact_settlement';

export type AccountingDocumentRow = {
  id: number;
  doc_type: DocumentType;
  reference: string;
  doc_date: string;
  party_name: string;
  amount: string;
  payment_method: string;
  expense_category: string;
  memo: string;
  status: string;
  from_bank: number | null;
  to_bank: number | null;
  instrument_type: string;
  instrument_number: string;
  due_date: string | null;
  journal_entry_id: number | null;
  created_at: string;
};

export type DocumentPayload = {
  doc_type: DocumentType;
  reference: string;
  doc_date: string;
  party_name?: string;
  amount: string;
  payment_method?: string;
  expense_category?: string;
  memo?: string;
  status?: string;
  from_bank?: number | null;
  to_bank?: number | null;
  instrument_type?: string;
  instrument_number?: string;
  due_date?: string | null;
};

export type BankAccountRow = {
  id: number;
  name: string;
  bank_name: string;
  account_number: string;
  routing_number: string;
  gl_account: number;
  gl_account_code: string;
  is_active: boolean;
  created_at: string;
};

export type BankAccountPayload = {
  name: string;
  bank_name?: string;
  account_number?: string;
  routing_number?: string;
};

export type TrialBalanceResponse = {
  from: string;
  to: string;
  rows: Array<{
    account_id: number;
    code: string;
    name: string;
    account_type?: string;
    debit: number;
    credit: number;
    net: number;
  }>;
  totals: { debit: number; credit: number; balanced: boolean };
};

export type LedgerResponse = {
  account: { id: number; code: string; name: string; account_type: string };
  from: string;
  to: string;
  opening_balance: number;
  closing_balance: number;
  rows: Array<{
    entry_id: number;
    entry_date: string;
    memo: string;
    source_type: string;
    source_id: string;
    description: string;
    debit: number;
    credit: number;
    balance: number;
  }>;
};

export type ProfitLossResponse = {
  from: string;
  to: string;
  revenue: number;
  expenses: number;
  net_income: number;
};

export type BalanceSheetSectionRow = { code: string; name: string; balance: number };

export type BalanceSheetResponse = {
  as_of: string;
  sections: {
    asset: BalanceSheetSectionRow[];
    liability: BalanceSheetSectionRow[];
    equity: BalanceSheetSectionRow[];
  };
  totals: { asset: number; liability: number; equity: number };
  liabilities_plus_equity: number;
};

export type CashFlowResponse = {
  from: string;
  to: string;
  cash_inflows: number;
  cash_outflows: number;
  net_cash_change: number;
};

export function formatMoney(n: number | string) {
  return `PKR ${Number(n).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data as Record<string, unknown>;
    if (typeof data.detail === 'string') return data.detail;
    if (Array.isArray(data.detail) && data.detail.length) return String(data.detail[0]);
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      if (Array.isArray(val) && val.length) return `${firstKey}: ${val[0]}`;
      if (typeof val === 'string') return `${firstKey}: ${val}`;
    }
  }
  return fallback;
}

export async function fetchAccounts(params?: {
  account_type?: string;
  search?: string;
}): Promise<AccountRow[]> {
  const { data } = await apiClient.get<AccountRow[]>('accounting/accounts/', { params });
  return data;
}

export async function createAccount(payload: AccountPayload): Promise<AccountRow> {
  const { data } = await apiClient.post<AccountRow>('accounting/accounts/', payload);
  return data;
}

export async function updateAccount(id: number, payload: Partial<AccountPayload>): Promise<AccountRow> {
  const { data } = await apiClient.patch<AccountRow>(`accounting/accounts/${id}/`, payload);
  return data;
}

export async function deleteAccount(id: number): Promise<void> {
  await apiClient.delete(`accounting/accounts/${id}/`);
}

export async function fetchJournalEntries(params?: {
  from?: string;
  to?: string;
  source_type?: string;
}): Promise<JournalEntryRow[]> {
  const { data } = await apiClient.get<JournalEntryRow[]>('accounting/journal-entries/', { params });
  return data;
}

export async function createGeneralJournal(payload: ManualJournalPayload): Promise<JournalEntryRow> {
  const { data } = await apiClient.post<JournalEntryRow>('accounting/journal-entries/', payload);
  return data;
}

export async function fetchLedger(
  accountId: number,
  from?: string,
  to?: string,
): Promise<LedgerResponse> {
  const { data } = await apiClient.get<LedgerResponse>('accounting/ledger/', {
    params: { account_id: accountId, from, to },
  });
  return data;
}

export async function fetchDocuments(params?: {
  doc_type?: DocumentType;
  from?: string;
  to?: string;
  status?: string;
}): Promise<AccountingDocumentRow[]> {
  const { data } = await apiClient.get<AccountingDocumentRow[]>('accounting/documents/', { params });
  return data;
}

export async function createDocument(payload: DocumentPayload): Promise<AccountingDocumentRow> {
  const { data } = await apiClient.post<AccountingDocumentRow>('accounting/documents/', payload);
  return data;
}

export async function updateDocument(
  id: number,
  payload: Partial<DocumentPayload>,
): Promise<AccountingDocumentRow> {
  const { data } = await apiClient.patch<AccountingDocumentRow>(`accounting/documents/${id}/`, payload);
  return data;
}

export async function deleteDocument(id: number): Promise<void> {
  await apiClient.delete(`accounting/documents/${id}/`);
}

export async function fetchBankAccounts(): Promise<BankAccountRow[]> {
  const { data } = await apiClient.get<BankAccountRow[]>('accounting/bank-accounts/');
  return data;
}

export async function createBankAccount(payload: BankAccountPayload): Promise<BankAccountRow> {
  const { data } = await apiClient.post<BankAccountRow>('accounting/bank-accounts/', payload);
  return data;
}

export async function updateBankAccount(
  id: number,
  payload: Partial<BankAccountPayload & { is_active: boolean }>,
): Promise<BankAccountRow> {
  const { data } = await apiClient.patch<BankAccountRow>(`accounting/bank-accounts/${id}/`, payload);
  return data;
}

export async function deleteBankAccount(id: number): Promise<void> {
  await apiClient.delete(`accounting/bank-accounts/${id}/`);
}

export async function fetchTrialBalance(from?: string, to?: string): Promise<TrialBalanceResponse> {
  const { data } = await apiClient.get<TrialBalanceResponse>('accounting/trial-balance/', {
    params: { from, to },
  });
  return data;
}

export async function fetchProfitLoss(from?: string, to?: string): Promise<ProfitLossResponse> {
  const { data } = await apiClient.get<ProfitLossResponse>('accounting/reports/profit-loss/', {
    params: { from, to },
  });
  return data;
}

export async function fetchBalanceSheet(asOf?: string, to?: string): Promise<BalanceSheetResponse> {
  const { data } = await apiClient.get<BalanceSheetResponse>('accounting/reports/balance-sheet/', {
    params: { as_of: asOf, to },
  });
  return data;
}

export async function fetchCashFlow(from?: string, to?: string): Promise<CashFlowResponse> {
  const { data } = await apiClient.get<CashFlowResponse>('accounting/reports/cash-flow/', {
    params: { from, to },
  });
  return data;
}

export type FinancialReportsBundle = {
  tb: TrialBalanceResponse | null;
  pnl: ProfitLossResponse | null;
  bs: BalanceSheetResponse | null;
  cf: CashFlowResponse | null;
};

export async function fetchFinancialReportsBundle(params?: {
  from?: string;
  to?: string;
  asOf?: string;
}): Promise<FinancialReportsBundle> {
  const from = params?.from;
  const to = params?.to;
  const asOf = params?.asOf;
  const settled = await Promise.allSettled([
    fetchTrialBalance(from, to),
    fetchProfitLoss(from, to),
    fetchBalanceSheet(asOf || to, to),
    fetchCashFlow(from, to),
  ]);
  return {
    tb: settled[0].status === 'fulfilled' ? settled[0].value : null,
    pnl: settled[1].status === 'fulfilled' ? settled[1].value : null,
    bs: settled[2].status === 'fulfilled' ? settled[2].value : null,
    cf: settled[3].status === 'fulfilled' ? settled[3].value : null,
  };
}

function csvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildFinancialReportsCsv(bundle: FinancialReportsBundle): string {
  const { tb: trial, pnl: profit, bs: sheet, cf: cash } = bundle;
  const lines: string[] = [];

  if (trial) {
    lines.push('Trial Balance', `Period,${trial.from},${trial.to}`, `Balanced,${trial.totals.balanced ? 'yes' : 'no'}`);
    lines.push('Code,Account,Debit,Credit,Net');
    for (const r of trial.rows || []) {
      lines.push([r.code, r.name, r.debit, r.credit, r.net].map(csvCell).join(','));
    }
    lines.push(`Totals,,${trial.totals.debit},${trial.totals.credit},`);
    lines.push('');
  }

  if (profit) {
    lines.push('Profit & Loss', `Period,${profit.from},${profit.to}`);
    lines.push('Revenue,Expenses,Net Income');
    lines.push([profit.revenue, profit.expenses, profit.net_income].map(csvCell).join(','));
    lines.push('');
  }

  if (sheet) {
    lines.push('Balance Sheet', `As of,${sheet.as_of}`);
    for (const title of ['Assets', 'Liabilities', 'Equity'] as const) {
      const key = title.toLowerCase() as 'asset' | 'liability' | 'equity';
      const section = sheet.sections[key] || [];
      lines.push(title);
      lines.push('Code,Account,Balance');
      for (const r of section) {
        lines.push([r.code, r.name, r.balance].map(csvCell).join(','));
      }
    }
    lines.push(
      `Totals,Assets,${sheet.totals.asset},Liabilities,${sheet.totals.liability},Equity,${sheet.totals.equity},L+E,${sheet.liabilities_plus_equity}`,
    );
    lines.push('');
  }

  if (cash) {
    lines.push('Cash Flow', `Period,${cash.from},${cash.to}`);
    lines.push('Cash Inflows,Cash Outflows,Net Change');
    lines.push([cash.cash_inflows, cash.cash_outflows, cash.net_cash_change].map(csvCell).join(','));
  }

  return lines.join('\n');
}

export function downloadCsvFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportFinancialReportsCsv(params?: {
  from?: string;
  to?: string;
  asOf?: string;
}): Promise<void> {
  const bundle = await fetchFinancialReportsBundle(params);
  if (!bundle.tb && !bundle.pnl && !bundle.bs && !bundle.cf) {
    throw new Error('NO_REPORT_DATA');
  }
  const csv = buildFinancialReportsCsv(bundle);
  if (!csv.trim()) {
    throw new Error('NO_REPORT_DATA');
  }
  const stamp = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`financial-reports-${stamp}.csv`, csv);
}
