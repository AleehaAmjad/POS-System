import React, { useEffect, useMemo, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Label } from '@/app/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/app/components/ui/dialog';
import { Search, Eye, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  type AccountRow,
  type JournalEntryRow,
  type ManualJournalLineInput,
  createGeneralJournal,
  fetchAccounts,
  fetchJournalEntries,
  formatMoney,
  getApiErrorMessage,
} from '@/services/accountingService';

const emptyLine = (): ManualJournalLineInput => ({
  account: 0,
  debit: '0',
  credit: '0',
  description: '',
});

interface JournalsApiProps {
  defaultShowCreate?: boolean;
}

export const JournalsApi: React.FC<JournalsApiProps> = ({ defaultShowCreate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [rows, setRows] = useState<JournalEntryRow[]>([]);
  const [detail, setDetail] = useState<JournalEntryRow | null>(null);
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [showCreate, setShowCreate] = useState(!!defaultShowCreate);
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [memo, setMemo] = useState('');
  const [lines, setLines] = useState<ManualJournalLineInput[]>([emptyLine(), emptyLine()]);

  const load = async () => {
    try {
      setRows(
        await fetchJournalEntries({
          from: from || undefined,
          to: to || undefined,
        }),
      );
    } catch {
      toast.error('Failed to load journals');
      setRows([]);
    }
  };

  useEffect(() => {
    load();
    fetchAccounts().then(setAccounts).catch(() => undefined);
  }, []);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return rows.filter(
      (r) =>
        !q ||
        String(r.id).includes(q) ||
        (r.memo || '').toLowerCase().includes(q) ||
        (r.source_type || '').toLowerCase().includes(q),
    );
  }, [rows, searchTerm]);

  const totals = (r: JournalEntryRow) => {
    let d = 0;
    let c = 0;
    for (const ln of r.lines || []) {
      d += Number(ln.debit || 0);
      c += Number(ln.credit || 0);
    }
    return { d, c };
  };

  const lineTotals = useMemo(() => {
    let d = 0;
    let c = 0;
    for (const ln of lines) {
      d += Number(ln.debit || 0);
      c += Number(ln.credit || 0);
    }
    return { d, c, balanced: Math.abs(d - c) < 0.001 && d > 0 };
  }, [lines]);

  const submitJournal = async () => {
    if (!lineTotals.balanced) {
      toast.error('Debits must equal credits');
      return;
    }
    try {
      await createGeneralJournal({
        entry_date: entryDate,
        memo,
        lines: lines.filter((ln) => ln.account && (Number(ln.debit) > 0 || Number(ln.credit) > 0)),
      });
      toast.success('Journal entry posted');
      setShowCreate(false);
      setMemo('');
      setLines([emptyLine(), emptyLine()]);
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to post journal'));
    }
  };

  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between items-center gap-4 flex-wrap">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Journal entries</h3>
            <p className="text-sm text-slate-600">All posted GL entries including sales, payroll, and manual journals</p>
          </div>
          <Button type="button" onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4 mr-2" />
            General entry
          </Button>
        </div>

        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <Label>From</Label>
            <Input type="date" className="mt-1" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label>To</Label>
            <Input type="date" className="mt-1" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <Button type="button" variant="outline" onClick={load}>
            Apply filter
          </Button>
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input
              placeholder="Search…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>ID</TableHead>
              <TableHead>Memo</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Debit</TableHead>
              <TableHead>Credit</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => {
              const { d, c } = totals(r);
              return (
                <TableRow key={r.id}>
                  <TableCell>{r.entry_date}</TableCell>
                  <TableCell className="font-medium">#{r.id}</TableCell>
                  <TableCell>{r.memo || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {r.source_type || '—'} {r.source_id || ''}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatMoney(d)}</TableCell>
                  <TableCell>{formatMoney(c)}</TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setDetail(r)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {!filtered.length && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-slate-500 py-8">
                  No journal entries.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Entry #{detail?.id}</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-2 text-sm">
              <p>
                <span className="text-slate-500">Date:</span> {detail.entry_date}
              </p>
              <p>
                <span className="text-slate-500">Memo:</span> {detail.memo || '—'}
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Acct</TableHead>
                    <TableHead>Debit</TableHead>
                    <TableHead>Credit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(detail.lines || []).map((ln) => (
                    <TableRow key={ln.id}>
                      <TableCell>{ln.account_code}</TableCell>
                      <TableCell>{ln.debit}</TableCell>
                      <TableCell>{ln.credit}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>General journal entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Date</Label>
                <Input type="date" className="mt-1" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
              </div>
              <div>
                <Label>Memo</Label>
                <Input className="mt-1" value={memo} onChange={(e) => setMemo(e.target.value)} />
              </div>
            </div>
            {lines.map((ln, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-end border-b pb-2">
                <div className="col-span-5">
                  <Label className="text-xs">Account</Label>
                  <select
                    className="border rounded-md w-full h-9 px-2 mt-1 text-sm bg-white"
                    value={ln.account || ''}
                    onChange={(e) => {
                      const next = [...lines];
                      next[idx] = { ...next[idx], account: Number(e.target.value) };
                      setLines(next);
                    }}
                  >
                    <option value="">Select</option>
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} — {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <Label className="text-xs">Debit</Label>
                  <Input
                    type="number"
                    className="mt-1"
                    value={ln.debit}
                    onChange={(e) => {
                      const next = [...lines];
                      next[idx] = { ...next[idx], debit: e.target.value, credit: '0' };
                      setLines(next);
                    }}
                  />
                </div>
                <div className="col-span-2">
                  <Label className="text-xs">Credit</Label>
                  <Input
                    type="number"
                    className="mt-1"
                    value={ln.credit}
                    onChange={(e) => {
                      const next = [...lines];
                      next[idx] = { ...next[idx], credit: e.target.value, debit: '0' };
                      setLines(next);
                    }}
                  />
                </div>
                <div className="col-span-2">
                  <Label className="text-xs">Note</Label>
                  <Input
                    className="mt-1"
                    value={ln.description}
                    onChange={(e) => {
                      const next = [...lines];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setLines(next);
                    }}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="col-span-1"
                  disabled={lines.length <= 2}
                  onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setLines([...lines, emptyLine()])}>
              Add line
            </Button>
            <p className="text-sm text-slate-600">
              Total debit {formatMoney(lineTotals.d)} · credit {formatMoney(lineTotals.c)} ·{' '}
              {lineTotals.balanced ? 'balanced' : 'not balanced'}
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={submitJournal}>
              Post entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
