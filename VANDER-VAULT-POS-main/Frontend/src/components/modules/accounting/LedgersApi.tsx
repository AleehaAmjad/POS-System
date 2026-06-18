import React, { useEffect, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import {
  type AccountRow,
  type LedgerResponse,
  fetchAccounts,
  fetchLedger,
  formatMoney,
} from '@/services/accountingService';

export const LedgersApi: React.FC = () => {
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [accountId, setAccountId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);

  useEffect(() => {
    fetchAccounts()
      .then(setAccounts)
      .catch(() => toast.error('Failed to load accounts'));
  }, []);

  const load = async () => {
    if (!accountId) {
      toast.error('Select an account');
      return;
    }
    try {
      setLedger(await fetchLedger(Number(accountId), from || undefined, to || undefined));
    } catch {
      toast.error('Failed to load ledger');
      setLedger(null);
    }
  };

  return (
    <Card className="p-6 border-slate-200 space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Account Ledger</h3>
        <p className="text-sm text-slate-600">
          Transaction history with running balance from all journal sources
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2">
          <Label>Account</Label>
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Select account" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={String(a.id)}>
                  {a.code} — {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>From</Label>
          <Input type="date" className="mt-1" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <Label>To</Label>
          <Input type="date" className="mt-1" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      <Button type="button" onClick={load}>
        <Download className="w-4 h-4 mr-2" />
        Load Ledger
      </Button>

      {ledger && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-4 border-slate-200">
              <p className="text-sm text-slate-600">Opening balance</p>
              <p className="text-xl font-bold">{formatMoney(ledger.opening_balance)}</p>
            </Card>
            <Card className="p-4 border-slate-200">
              <p className="text-sm text-slate-600">Closing balance</p>
              <p className="text-xl font-bold">{formatMoney(ledger.closing_balance)}</p>
            </Card>
            <Card className="p-4 border-slate-200">
              <p className="text-sm text-slate-600">Account</p>
              <p className="text-xl font-bold">
                {ledger.account.code}
              </p>
              <p className="text-sm text-slate-500">{ledger.account.name}</p>
            </Card>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Journal</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Memo</TableHead>
                <TableHead>Debit</TableHead>
                <TableHead>Credit</TableHead>
                <TableHead>Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.rows.map((row) => (
                <TableRow key={`${row.entry_id}-${row.debit}-${row.credit}-${row.entry_date}`}>
                  <TableCell>{row.entry_date}</TableCell>
                  <TableCell>#{row.entry_id}</TableCell>
                  <TableCell className="text-xs">
                    {row.source_type}
                    {row.source_id ? ` / ${row.source_id}` : ''}
                  </TableCell>
                  <TableCell>{row.memo || row.description || '—'}</TableCell>
                  <TableCell>{row.debit > 0 ? formatMoney(row.debit) : '—'}</TableCell>
                  <TableCell>{row.credit > 0 ? formatMoney(row.credit) : '—'}</TableCell>
                  <TableCell className="font-medium">{formatMoney(row.balance)}</TableCell>
                </TableRow>
              ))}
              {!ledger.rows.length && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-slate-500 py-8">
                    No transactions in this period.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </>
      )}
    </Card>
  );
};
