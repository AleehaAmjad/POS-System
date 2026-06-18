import React, { useEffect, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { DollarSign, TrendingUp, TrendingDown, Landmark } from 'lucide-react';
import {
  type JournalEntryRow,
  fetchBankAccounts,
  fetchJournalEntries,
  fetchProfitLoss,
  fetchCashFlow,
  formatMoney,
} from '@/services/accountingService';

function entryTotals(entry: JournalEntryRow) {
  let d = 0;
  let c = 0;
  for (const ln of entry.lines || []) {
    d += Number(ln.debit || 0);
    c += Number(ln.credit || 0);
  }
  return { d, c };
}

export const AccountingDashboard: React.FC = () => {
  const [entries, setEntries] = useState<JournalEntryRow[]>([]);
  const [pnl, setPnl] = useState<{ revenue: number; expenses: number; net_income: number } | null>(null);
  const [cash, setCash] = useState<{ net_cash_change: number } | null>(null);
  const [bankCount, setBankCount] = useState(0);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const [j, p, cf, banks] = await Promise.all([
          fetchJournalEntries(),
          fetchProfitLoss(),
          fetchCashFlow(),
          fetchBankAccounts(),
        ]);
        if (c) return;
        setEntries(j.slice(0, 8));
        setPnl(p);
        setCash(cf);
        setBankCount(banks.filter((b) => b.is_active).length);
      } catch {
        if (!c) {
          setEntries([]);
          setPnl(null);
          setCash(null);
        }
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Revenue (period)</p>
              <p className="text-xl font-bold">{pnl ? formatMoney(pnl.revenue) : '—'}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Expenses (period)</p>
              <p className="text-xl font-bold">{pnl ? formatMoney(pnl.expenses) : '—'}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Net income</p>
              <p className="text-xl font-bold">{pnl ? formatMoney(pnl.net_income) : '—'}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
              <Landmark className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Net cash change</p>
              <p className="text-xl font-bold">{cash ? formatMoney(cash.net_cash_change) : '—'}</p>
              <p className="text-xs text-slate-500">{bankCount} active bank accounts</p>
            </div>
          </div>
        </Card>
      </div>

      <div>
        <h4 className="font-semibold text-slate-900 mb-4">Recent journal entries</h4>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Entry</TableHead>
              <TableHead>Memo</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Debit</TableHead>
              <TableHead>Credit</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((e) => {
              const { d, c } = entryTotals(e);
              return (
                <TableRow key={e.id}>
                  <TableCell>{e.entry_date}</TableCell>
                  <TableCell className="font-medium">#{e.id}</TableCell>
                  <TableCell>{e.memo || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {e.source_type || '—'} {e.source_id || ''}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatMoney(d)}</TableCell>
                  <TableCell>{formatMoney(c)}</TableCell>
                  <TableCell>
                    <Badge className="bg-green-100 text-green-700">Posted</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
            {!entries.length && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-slate-500 py-8">
                  No journal entries yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
