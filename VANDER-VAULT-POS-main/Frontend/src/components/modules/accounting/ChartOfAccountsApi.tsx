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
import { Search, Plus, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  type AccountPayload,
  type AccountRow,
  createAccount,
  deleteAccount,
  fetchAccounts,
  getApiErrorMessage,
  updateAccount,
} from '@/services/accountingService';

const emptyForm = (): AccountPayload => ({
  code: '',
  name: '',
  account_type: 'expense',
  parent: null,
  is_posting: true,
});

export const ChartOfAccountsApi: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [rows, setRows] = useState<AccountRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AccountRow | null>(null);
  const [form, setForm] = useState<AccountPayload>(emptyForm());

  const load = async () => {
    try {
      setRows(await fetchAccounts());
    } catch {
      toast.error('Failed to load accounts');
      setRows([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((a) => {
      const q = searchTerm.toLowerCase();
      const matches = !q || a.code.toLowerCase().includes(q) || a.name.toLowerCase().includes(q);
      const t = typeFilter === 'all' || a.account_type === typeFilter;
      return matches && t;
    });
  }, [rows, searchTerm, typeFilter]);

  const parentLabel = (parentId: number | null) => {
    if (!parentId) return '—';
    const p = rows.find((r) => r.id === parentId);
    return p ? p.code : `#${parentId}`;
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (a: AccountRow) => {
    if (a.is_system) {
      toast.error('System accounts cannot be edited');
      return;
    }
    setEditing(a);
    setForm({
      code: a.code,
      name: a.name,
      account_type: a.account_type,
      parent: a.parent,
      is_posting: a.is_posting,
    });
    setShowForm(true);
  };

  const save = async () => {
    if (!form.code.trim() || !form.name.trim()) {
      toast.error('Code and name are required');
      return;
    }
    try {
      if (editing) {
        await updateAccount(editing.id, form);
        toast.success('Account updated');
      } else {
        await createAccount(form);
        toast.success('Account created');
      }
      setShowForm(false);
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to save account'));
    }
  };

  const remove = async (a: AccountRow) => {
    if (a.is_system) {
      toast.error('System accounts cannot be deleted');
      return;
    }
    try {
      await deleteAccount(a.id);
      toast.success('Account deleted');
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to delete account'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-4 flex-wrap">
        <div className="flex gap-4 flex-1 min-w-[240px]">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input
              placeholder="Search accounts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            className="border rounded-md px-3 text-sm w-40 h-10 bg-white"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All types</option>
            <option value="asset">asset</option>
            <option value="liability">liability</option>
            <option value="equity">equity</option>
            <option value="revenue">revenue</option>
            <option value="expense">expense</option>
          </select>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Add account
        </Button>
      </div>

      <Card className="border-slate-200 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Parent</TableHead>
              <TableHead>Posting</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-medium">{a.code}</TableCell>
                <TableCell>{a.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{a.account_type}</Badge>
                </TableCell>
                <TableCell>{parentLabel(a.parent)}</TableCell>
                <TableCell>{a.is_posting ? 'Yes' : 'No'}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {!a.is_system && (
                      <>
                        <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(a)}>
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => remove(a)}>
                          <Trash2 className="w-3 h-3 text-red-500" />
                        </Button>
                      </>
                    )}
                    {a.is_system && (
                      <Badge variant="outline" className="text-xs">
                        System
                      </Badge>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-slate-500 text-center py-8">
                  No accounts found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit account' : 'New account'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Code</Label>
              <Input
                className="mt-1"
                value={form.code}
                disabled={!!editing}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <Label>Name</Label>
              <Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>Type</Label>
              <select
                className="border rounded-md w-full h-10 px-3 mt-1 bg-white"
                value={form.account_type}
                onChange={(e) => setForm({ ...form, account_type: e.target.value })}
              >
                <option value="asset">asset</option>
                <option value="liability">liability</option>
                <option value="equity">equity</option>
                <option value="revenue">revenue</option>
                <option value="expense">expense</option>
              </select>
            </div>
            <div>
              <Label>Parent account (optional)</Label>
              <select
                className="border rounded-md w-full h-10 px-3 mt-1 bg-white"
                value={form.parent ?? ''}
                onChange={(e) =>
                  setForm({ ...form, parent: e.target.value ? Number(e.target.value) : null })
                }
              >
                <option value="">None</option>
                {rows.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={save}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
