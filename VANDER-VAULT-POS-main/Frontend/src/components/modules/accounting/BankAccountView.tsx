import React, { useEffect, useState } from 'react';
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
  type BankAccountPayload,
  type BankAccountRow,
  createBankAccount,
  deleteBankAccount,
  fetchBankAccounts,
  getApiErrorMessage,
  updateBankAccount,
} from '@/services/accountingService';

const emptyForm = (): BankAccountPayload => ({
  name: '',
  bank_name: '',
  account_number: '',
  routing_number: '',
});

export const BankAccountView: React.FC = () => {
  const [rows, setRows] = useState<BankAccountRow[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<BankAccountRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BankAccountRow | null>(null);
  const [form, setForm] = useState<BankAccountPayload>(emptyForm());

  const load = async () => {
    try {
      setRows(await fetchBankAccounts());
    } catch {
      toast.error('Failed to load bank accounts');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase();
    return !q || r.name.toLowerCase().includes(q) || (r.bank_name || '').toLowerCase().includes(q);
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (row: BankAccountRow) => {
    if (!row.is_active) {
      toast.error('Inactive accounts cannot be edited');
      return;
    }
    setEditing(row);
    setForm({
      name: row.name,
      bank_name: row.bank_name,
      account_number: row.account_number,
      routing_number: row.routing_number,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(emptyForm());
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast.error('Account name is required');
      return;
    }
    try {
      if (editing) {
        await updateBankAccount(editing.id, form);
        toast.success('Bank account updated');
      } else {
        await createBankAccount(form);
        toast.success('Bank account created');
      }
      closeForm();
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to save bank account'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteBankAccount(deleteTarget.id);
      toast.success('Bank account deactivated');
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Cannot delete bank account'));
    }
  };

  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Bank Accounts</h3>
            <p className="text-sm text-slate-600">Each account links to a dedicated GL sub-account</p>
          </div>
          <Button type="button" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add Bank Account
          </Button>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search…" className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Bank</TableHead>
              <TableHead>Account #</TableHead>
              <TableHead>GL Code</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell>{r.bank_name || '—'}</TableCell>
                <TableCell>{r.account_number || '—'}</TableCell>
                <TableCell>{r.gl_account_code}</TableCell>
                <TableCell>
                  <Badge className={r.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}>
                    {r.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {r.is_active && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(r)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                    )}
                    {r.is_active && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteTarget(r)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!filtered.length && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-slate-500 py-8">
                  No bank accounts.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={showForm} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Bank Account' : 'Add Bank Account'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Account Name</Label>
              <Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>Bank Name</Label>
              <Input className="mt-1" value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Account Number</Label>
                <Input className="mt-1" value={form.account_number} onChange={(e) => setForm({ ...form, account_number: e.target.value })} />
              </div>
              <div>
                <Label>Routing Number</Label>
                <Input className="mt-1" value={form.routing_number} onChange={(e) => setForm({ ...form, routing_number: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeForm}>
              Cancel
            </Button>
            <Button type="button" onClick={save}>
              {editing ? 'Save changes' : 'Add Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate bank account?</AlertDialogTitle>
            <AlertDialogDescription>
              The account will be marked inactive. It cannot be removed if linked to accounting documents.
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
