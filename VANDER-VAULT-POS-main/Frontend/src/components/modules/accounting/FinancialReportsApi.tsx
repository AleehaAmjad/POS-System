import React, { useCallback, useEffect, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import {
  type BalanceSheetResponse,
  type CashFlowResponse,
  type ProfitLossResponse,
  type TrialBalanceResponse,
  exportFinancialReportsCsv,
  fetchFinancialReportsBundle,
  formatMoney,
} from '@/services/accountingService';

interface FinancialReportsApiProps {
  exportHandlerRef?: React.MutableRefObject<(() => void) | null>;
}

export const FinancialReportsApi: React.FC<FinancialReportsApiProps> = ({ exportHandlerRef }) => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [asOf, setAsOf] = useState('');
  const [tb, setTb] = useState<TrialBalanceResponse | null>(null);
  const [pnl, setPnl] = useState<ProfitLossResponse | null>(null);
  const [bs, setBs] = useState<BalanceSheetResponse | null>(null);
  const [cf, setCf] = useState<CashFlowResponse | null>(null);

  const reportParams = useCallback(
    () => ({
      from: from || undefined,
      to: to || undefined,
      asOf: asOf || undefined,
    }),
    [from, to, asOf],
  );

  const loadAll = async (showFeedback = false) => {
    try {
      const bundle = await fetchFinancialReportsBundle(reportParams());
      setTb(bundle.tb);
      setPnl(bundle.pnl);
      setBs(bundle.bs);
      setCf(bundle.cf);
      if (!bundle.tb && !bundle.pnl && !bundle.bs && !bundle.cf) {
        if (showFeedback) toast.error('Failed to refresh reports.');
        return;
      }
      if (showFeedback) toast.success('Reports refreshed successfully.');
    } catch {
      if (showFeedback) toast.error('Failed to refresh reports.');
    }
  };

  const exportReports = useCallback(async () => {
    try {
      await exportFinancialReportsCsv(reportParams());
    } catch {
      toast.error('No report data available. Please refresh reports first.');
    }
  }, [reportParams]);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!exportHandlerRef) return;
    exportHandlerRef.current = () => {
      void exportReports();
    };
    return () => {
      exportHandlerRef.current = null;
    };
  }, [exportReports, exportHandlerRef]);

  const dateFilters = (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
      <div>
        <Label>From</Label>
        <Input type="date" className="mt-1" value={from} onChange={(e) => setFrom(e.target.value)} />
      </div>
      <div>
        <Label>To</Label>
        <Input type="date" className="mt-1" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <div>
        <Label>Balance sheet as of</Label>
        <Input type="date" className="mt-1" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
      </div>
      <div className="flex items-end">
        <Button type="button" onClick={() => void loadAll(true)}>
          <Download className="w-4 h-4 mr-2" />
          Refresh reports
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {dateFilters}
      <Tabs defaultValue="trial">
        <TabsList>
          <TabsTrigger value="trial">Trial Balance</TabsTrigger>
          <TabsTrigger value="pnl">Profit & Loss</TabsTrigger>
          <TabsTrigger value="bs">Balance Sheet</TabsTrigger>
          <TabsTrigger value="cf">Cash Flow</TabsTrigger>
        </TabsList>

        <TabsContent value="trial" className="mt-4">
          <Card className="p-6 border-slate-200">
            {tb && (
              <p className="text-sm text-slate-600 mb-2">
                {tb.from} → {tb.to} · Balanced: {tb.totals.balanced ? 'yes' : 'no'}
              </p>
            )}
            <ReportTable
              headers={['Code', 'Account', 'Debit', 'Credit', 'Net']}
              rows={(tb?.rows || []).map((r) => [
                r.code,
                r.name,
                formatMoney(r.debit),
                formatMoney(r.credit),
                formatMoney(r.net),
              ])}
            />
          </Card>
        </TabsContent>

        <TabsContent value="pnl" className="mt-4">
          <Card className="p-6 border-slate-200 space-y-4">
            {pnl && (
              <div className="grid grid-cols-3 gap-4">
                <SummaryCard label="Revenue" value={formatMoney(pnl.revenue)} />
                <SummaryCard label="Expenses" value={formatMoney(pnl.expenses)} />
                <SummaryCard label="Net income" value={formatMoney(pnl.net_income)} />
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="bs" className="mt-4">
          <Card className="p-6 border-slate-200 space-y-4">
            {bs && (
              <>
                <p className="text-sm text-slate-600">As of {bs.as_of}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <SectionTable title="Assets" rows={bs.sections.asset} />
                  <SectionTable title="Liabilities" rows={bs.sections.liability} />
                  <SectionTable title="Equity" rows={bs.sections.equity} />
                </div>
                <p className="font-medium">
                  Assets {formatMoney(bs.totals.asset)} · L+E {formatMoney(bs.liabilities_plus_equity)}
                </p>
              </>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="cf" className="mt-4">
          <Card className="p-6 border-slate-200">
            {cf && (
              <div className="grid grid-cols-3 gap-4">
                <SummaryCard label="Cash inflows" value={formatMoney(cf.cash_inflows)} />
                <SummaryCard label="Cash outflows" value={formatMoney(cf.cash_outflows)} />
                <SummaryCard label="Net change" value={formatMoney(cf.net_cash_change)} />
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const SummaryCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <Card className="p-4 border-slate-200">
    <p className="text-sm text-slate-600">{label}</p>
    <p className="text-xl font-bold mt-1">{value}</p>
  </Card>
);

const ReportTable: React.FC<{ headers: string[]; rows: string[][] }> = ({ headers, rows }) => (
  <Table>
    <TableHeader>
      <TableRow>
        {headers.map((h) => (
          <TableHead key={h}>{h}</TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map((row, i) => (
        <TableRow key={i}>
          {row.map((cell, j) => (
            <TableCell key={j} className={j === 0 ? 'font-medium' : ''}>
              {cell}
            </TableCell>
          ))}
        </TableRow>
      ))}
      {!rows.length && (
        <TableRow>
          <TableCell colSpan={headers.length} className="text-center text-slate-500 py-8">
            No data.
          </TableCell>
        </TableRow>
      )}
    </TableBody>
  </Table>
);

const SectionTable: React.FC<{
  title: string;
  rows: Array<{ code: string; name: string; balance: number }>;
}> = ({ title, rows }) => (
  <div>
    <h4 className="font-semibold mb-2">{title}</h4>
    <Table>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={`${r.code}-${r.name}`}>
            <TableCell className="text-sm">{r.code}</TableCell>
            <TableCell className="text-sm">{r.name}</TableCell>
            <TableCell className="text-sm text-right">{formatMoney(r.balance)}</TableCell>
          </TableRow>
        ))}
        {!rows.length && (
          <TableRow>
            <TableCell colSpan={3} className="text-slate-500 text-sm">
              —
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  </div>
);
