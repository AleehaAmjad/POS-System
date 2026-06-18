import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/app/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/app/components/ui/alert-dialog';
import { Edit, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  type AccountingDocumentRow,
  type BankAccountRow,
  type DocumentPayload,
  type DocumentType,
  createDocument,
  deleteDocument,
  fetchBankAccounts,
  fetchDocuments,
  formatMoney,
  getApiErrorMessage,
  updateDocument,
} from '@/services/accountingService';

export type DocumentViewConfig = {
  docType: DocumentType;
  title: string;
  description: string;
  referencePrefix: string;
  showExpenseCategory?: boolean;
  showInstrumentFields?: boolean;
  showTransferBanks?: boolean;
  showDepositBank?: boolean;
};

const defaultForm = (docType: DocumentType, prefix: string): DocumentPayload => ({
  doc_type: docType,
  reference: `${prefix}-${Date.now().toString().slice(-6)}`,
  doc_date: new Date().toISOString().slice(0, 10),
  party_name: '',
  amount: '0',
  payment_method: 'cash',
  expense_category: '',
  memo: '',
  status: 'posted',
  from_bank: null,
  to_bank: null,
  instrument_type: 'cheque',
  instrument_number: '',
  due_date: null,
});

export const DocumentView: React.FC<{ config: DocumentViewConfig }> = ({ config }) => {
  const [rows, setRows] = useState<AccountingDocumentRow[]>([]);
  const [banks, setBanks] = useState<BankAccountRow[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AccountingDocumentRow | null>(null);
  const [form, setForm] = useState<DocumentPayload>(() => defaultForm(config.docType, config.referencePrefix));
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [docs, bankList] = await Promise.all([
        fetchDocuments({ doc_type: config.docType }),
        fetchBankAccounts(),
      ]);
      setRows(docs);
      setBanks(bankList.filter((b) => b.is_active));
    } catch {
      toast.error(`Failed to load ${config.title}`);
      setRows([]);
    }
  }, [config.docType, config.title]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.reference.toLowerCase().includes(q) ||
        (r.party_name || '').toLowerCase().includes(q) ||
        (r.memo || '').toLowerCase().includes(q),
    );
  }, [rows, searchTerm]);

  const openCreate = () => {
    setEditing(null);
    setForm(defaultForm(config.docType, config.referencePrefix));
    setShowForm(true);
  };

  const openEdit = (row: AccountingDocumentRow) => {
    if (row.status === 'cancelled') return;
    setEditing(row);
    setForm({
      doc_type: config.docType,
      reference: row.reference,
      doc_date: row.doc_date,
      party_name: row.party_name,
      amount: String(row.amount),
      payment_method: row.payment_method,
      expense_category: row.expense_category,
      memo: row.memo,
      status: row.status,
      from_bank: row.from_bank,
      to_bank: row.to_bank,
      instrument_type: row.instrument_type || 'cheque',
      instrument_number: row.instrument_number,
      due_date: row.due_date,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(defaultForm(config.docType, config.referencePrefix));
  };

  const save = async () => {
    if (!form.reference.trim() || Number(form.amount) <= 0) {
      toast.error('Reference and amount are required');
      return;
    }
    if (config.showTransferBanks && (!form.from_bank || !form.to_bank)) {
      toast.error('Select from and to bank accounts');
      return;
    }
    try {
      if (editing) {
        if (editing.journal_entry_id) {
          await updateDocument(editing.id, { status: 'cancelled' });
          await createDocument({
            ...form,
            doc_type: config.docType,
            reference: `${form.reference}-ADJ-${Date.now().toString().slice(-6)}`,
            status: 'posted',
          });
          toast.success('Updated (previous entry cancelled)');
        } else {
          await updateDocument(editing.id, { ...form, doc_type: config.docType });
          toast.success('Updated');
        }
      } else {
        await createDocument({ ...form, doc_type: config.docType });
        toast.success(`${config.title} recorded`);
      }
      closeForm();
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to save'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    const row = rows.find((r) => r.id === deleteId);
    try {
      if (row?.journal_entry_id || row?.status === 'posted') {
        await updateDocument(deleteId, { status: 'cancelled' });
        toast.success('Record cancelled');
      } else {
        await deleteDocument(deleteId);
        toast.success('Deleted');
      }
      setDeleteId(null);
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Cannot remove this record'));
    }
  };

  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{config.title}</h3>
            <p className="text-sm text-slate-600">{config.description}</p>
          </div>
          <Button type="button" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add New
          </Button>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input
            placeholder="Search reference, party, memo…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Party</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Journal</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{r.doc_date}</TableCell>
                <TableCell className="font-medium">{r.reference}</TableCell>
                <TableCell>{r.party_name || '—'}</TableCell>
                <TableCell>{formatMoney(r.amount)}</TableCell>
                <TableCell>{r.payment_method.replace('_', ' ')}</TableCell>
                <TableCell>
                  <Badge
                    className={
                      r.status === 'posted'
                        ? 'bg-green-100 text-green-700'
                        : r.status === 'cancelled'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-slate-100 text-slate-700'
                    }
                  >
                    {r.status}
                  </Badge>
                </TableCell>
                <TableCell>{r.journal_entry_id ? `#${r.journal_entry_id}` : '—'}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {r.status !== 'cancelled' && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(r)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                    )}
                    {r.status !== 'cancelled' && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteId(r.id)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!filtered.length && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-slate-500 py-8">
                  No records yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={showForm} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${config.title}` : `New ${config.title}`}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div>
              <Label>Reference</Label>
              <Input className="mt-1" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" className="mt-1" value={form.doc_date} onChange={(e) => setForm({ ...form, doc_date: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Party / Description</Label>
              <Input className="mt-1" value={form.party_name} onChange={(e) => setForm({ ...form, party_name: e.target.value })} />
            </div>
            <div>
              <Label>Amount</Label>
              <Input type="number" min={0} step="0.01" className="mt-1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <Label>Payment Method</Label>
              <Select value={form.payment_method} onValueChange={(v) => setForm({ ...form, payment_method: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {config.showExpenseCategory && (
              <div className="col-span-2">
                <Label>Category</Label>
                <Input className="mt-1" value={form.expense_category} onChange={(e) => setForm({ ...form, expense_category: e.target.value })} />
              </div>
            )}
            {config.showDepositBank && (
              <div className="col-span-2">
                <Label>Deposit To Bank</Label>
                <Select
                  value={form.to_bank ? String(form.to_bank) : ''}
                  onValueChange={(v) => setForm({ ...form, to_bank: v ? Number(v) : null })}
                >
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select bank" /></SelectTrigger>
                  <SelectContent>
                    {banks.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>{b.name} ({b.gl_account_code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {config.showTransferBanks && (
              <>
                <div>
                  <Label>From Bank</Label>
                  <Select
                    value={form.from_bank ? String(form.from_bank) : ''}
                    onValueChange={(v) => setForm({ ...form, from_bank: v ? Number(v) : null })}
                  >
                    <SelectTrigger className="mt-1"><SelectValue placeholder="From" /></SelectTrigger>
                    <SelectContent>
                      {banks.map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>To Bank</Label>
                  <Select
                    value={form.to_bank ? String(form.to_bank) : ''}
                    onValueChange={(v) => setForm({ ...form, to_bank: v ? Number(v) : null })}
                  >
                    <SelectTrigger className="mt-1"><SelectValue placeholder="To" /></SelectTrigger>
                    <SelectContent>
                      {banks.map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            {config.showInstrumentFields && (
              <>
                <div>
                  <Label>Instrument Type</Label>
                  <Select value={form.instrument_type} onValueChange={(v) => setForm({ ...form, instrument_type: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cheque">Cheque</SelectItem>
                      <SelectItem value="dd">Demand Draft</SelectItem>
                      <SelectItem value="promissory">Promissory Note</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Number</Label>
                  <Input className="mt-1" value={form.instrument_number} onChange={(e) => setForm({ ...form, instrument_number: e.target.value })} />
                </div>
                <div>
                  <Label>Due Date</Label>
                  <Input type="date" className="mt-1" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </>
            )}
            <div className="col-span-2">
              <Label>Memo</Label>
              <Input className="mt-1" value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
            <Button type="button" onClick={save}>{editing ? 'Save changes' : 'Save & Post'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove record?</AlertDialogTitle>
            <AlertDialogDescription>
              Posted records will be cancelled (journal entry preserved). Drafts are permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
