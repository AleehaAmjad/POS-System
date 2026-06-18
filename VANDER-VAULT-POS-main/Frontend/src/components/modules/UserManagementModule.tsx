import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Switch } from '@/app/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { UserPlus, Search, Shield, Activity, Settings as SettingsIcon } from 'lucide-react';
import {
  listStoreUsers,
  createStoreEmployee,
  patchStoreUserPrimaryRole,
  fetchUserDirectPermissions,
  saveUserDirectPermissions,
  type StoreUserRow,
} from '@/services/userDirectoryService';
import { listPermissionCatalog, listStoreRoles, type PermissionRow, type RoleRow } from '@/services/rbacService';

type EmployeeRole =
  | 'cashier'
  | 'admin'
  | 'inventory_officer'
  | 'manufacturing_manager'
  | 'hr_manager'
  | 'tax_handler'
  | 'employee';

export const UserManagementModule: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [users, setUsers] = useState<StoreUserRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [catalog, setCatalog] = useState<PermissionRow[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<EmployeeRole>('cashier');
  const [permSelections, setPermSelections] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [permUser, setPermUser] = useState<StoreUserRow | null>(null);
  const [permDraft, setPermDraft] = useState<Record<string, boolean>>({});
  const [roleUser, setRoleUser] = useState<StoreUserRow | null>(null);
  const [rolePick, setRolePick] = useState<string>('');
  const [rolePickDisplay, setRolePickDisplay] = useState<string>('');

  const refreshUsers = useCallback(async () => {
    try {
      setUsers(await listStoreUsers());
    } catch {
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [u, r, p] = await Promise.all([listStoreUsers(), listStoreRoles(), listPermissionCatalog()]);
        if (!cancelled) {
          setUsers(u);
          setRoles(r);
          setCatalog(p);
        }
      } catch {
        if (!cancelled) {
          setUsers([]);
          setRoles([]);
          setCatalog([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!addOpen || !catalog.length) return;
    const next: Record<string, boolean> = {};
    for (const p of catalog) next[p.codename] = false;
    setPermSelections(next);
  }, [addOpen, catalog]);

  useEffect(() => {
    if (!permUser) return;
    let cancelled = false;
    (async () => {
      try {
        const codes = await fetchUserDirectPermissions(permUser.id);
        const draft: Record<string, boolean> = {};
        for (const p of catalog) draft[p.codename] = codes.includes(p.codename);
        if (!cancelled) setPermDraft(draft);
      } catch {
        if (!cancelled) setPermDraft({});
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [permUser, catalog]);

  useEffect(() => {
    if (roleUser) {
      setRolePick(roleUser.primary_role != null ? String(roleUser.primary_role) : '__none__');
      setRolePickDisplay(roleUser.role ?? '');
    }
  }, [roleUser]);

  const filteredUsers = useMemo(() => {
    return users
      .map((u) => ({
        id: String(u.id),
        raw: u,
        name: `${u.first_name} ${u.last_name}`.trim() || u.username,
        email: u.email || u.username,
        role: u.role,
        status: u.is_active ? 'active' : 'inactive',
        lastLogin: u.last_login ? u.last_login.slice(0, 10) : '',
      }))
      .filter((user) => {
        const matchesSearch =
          user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = selectedRole === 'all' || user.role === selectedRole;
        return matchesSearch && matchesRole;
      });
  }, [users, searchTerm, selectedRole]);

  const roleColors: Record<string, string> = {
    super_admin: 'bg-purple-100 text-purple-700',
    admin: 'bg-blue-100 text-blue-700',
    cashier: 'bg-green-100 text-green-700',
    inventory_officer: 'bg-orange-100 text-orange-700',
    manufacturing_manager: 'bg-teal-100 text-teal-700',
    hr: 'bg-pink-100 text-pink-700',
    tax: 'bg-amber-100 text-amber-700',
    employee: 'bg-slate-100 text-slate-700',
  };

  const catalogByModule = useMemo(() => {
    const m = new Map<string, PermissionRow[]>();
    for (const p of catalog) {
      const mod = p.module || 'other';
      if (!m.has(mod)) m.set(mod, []);
      m.get(mod)!.push(p);
    }
    return m;
  }, [catalog]);

  const handleCreateUser = async () => {
    setSaving(true);
    try {
      const extra = catalog.filter((p) => permSelections[p.codename]).map((p) => p.codename);
      const created = await createStoreEmployee({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
        role: newUserRole,
      });
      if (extra.length) await saveUserDirectPermissions(created.id, extra);
      await refreshUsers();
      setAddOpen(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      setNewUserRole('cashier');
      setPermSelections({});
    } finally {
      setSaving(false);
    }
  };

  const handleSavePermissions = async () => {
    if (!permUser) return;
    setSaving(true);
    try {
      const codes = catalog.filter((p) => permDraft[p.codename]).map((p) => p.codename);
      await saveUserDirectPermissions(permUser.id, codes);
      setPermUser(null);
      await refreshUsers();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRole = async () => {
    if (!roleUser) return;
    setSaving(true);
    try {
      const id = rolePick && rolePick !== '__none__' ? Number(rolePick) : null;
      const changedDisplayRole = rolePickDisplay && rolePickDisplay !== roleUser.role ? rolePickDisplay : undefined;
      await patchStoreUserPrimaryRole(roleUser.id, id, changedDisplayRole);
      setRoleUser(null);
      await refreshUsers();
    } finally {
      setSaving(false);
    }
  };

  const activeCount = users.filter((u) => u.is_active).length;
  const adminCount = users.filter((u) => u.role === 'super_admin' || u.role === 'admin').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex-1 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input
              placeholder="Search users by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Select value={selectedRole} onValueChange={setSelectedRole}>
            <SelectTrigger className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="super_admin">Super Admin</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="cashier">Cashier</SelectItem>
              <SelectItem value="inventory_officer">Inventory Officer</SelectItem>
              <SelectItem value="manufacturing_manager">Manufacturing Manager</SelectItem>
              <SelectItem value="hr">HR</SelectItem>
              <SelectItem value="tax">Tax Handler</SelectItem>
              <SelectItem value="employee">Employee</SelectItem>
            </SelectContent>
          </Select>
          <Button type="button" onClick={() => setAddOpen(true)}>
            <UserPlus className="w-4 h-4 mr-2" />
            Add User
          </Button>
        </div>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">User Details</TabsTrigger>
              <TabsTrigger value="permissions">Extra permissions</TabsTrigger>
            </TabsList>
            <TabsContent value="details" className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="userFirst">First name</Label>
                  <Input
                    id="userFirst"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="userLast">Last name</Label>
                  <Input id="userLast" value={lastName} onChange={(e) => setLastName(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="userEmail">Email</Label>
                  <Input
                    id="userEmail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="userPassword">Password</Label>
                  <Input
                    id="userPassword"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="col-span-2">
                  <Label>Template role</Label>
                  <Select value={newUserRole} onValueChange={(v) => setNewUserRole(v as EmployeeRole)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cashier">Cashier</SelectItem>
                      <SelectItem value="admin">Manager / Admin</SelectItem>
                      <SelectItem value="inventory_officer">Inventory officer</SelectItem>
                      <SelectItem value="manufacturing_manager">Manufacturing manager</SelectItem>
                      <SelectItem value="hr_manager">HR manager</SelectItem>
                      <SelectItem value="tax_handler">Tax handler</SelectItem>
                      <SelectItem value="employee">Employee (self-service)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-1">
                    RBAC primary role is assigned automatically; use the Extra permissions tab for overrides.
                  </p>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="permissions" className="space-y-4 py-4">
              <p className="text-sm text-slate-600">
                Optional direct grants on top of the role. Same codenames as the backend permission catalog.
              </p>
              {Array.from(catalogByModule.entries()).map(([module, perms]) => (
                <Card key={module} className="p-4 border-slate-200">
                  <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    {module}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {perms.map((permission) => (
                      <div key={permission.codename} className="flex items-center justify-between gap-2">
                        <Label htmlFor={`np-${permission.codename}`} className="text-sm">
                          {permission.name}
                        </Label>
                        <Switch
                          id={`np-${permission.codename}`}
                          checked={!!permSelections[permission.codename]}
                          onCheckedChange={(v) =>
                            setPermSelections((prev) => ({ ...prev, [permission.codename]: !!v }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleCreateUser} disabled={saving || !email || !password || !firstName}>
              {saving ? 'Saving…' : 'Create User'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!permUser} onOpenChange={(o) => !o && setPermUser(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Direct permissions{permUser ? ` — ${permUser.username}` : ''}</DialogTitle>
          </DialogHeader>
          {Array.from(catalogByModule.entries()).map(([module, perms]) => (
            <Card key={module} className="p-4 border-slate-200">
              <h4 className="font-semibold text-slate-900 mb-3">{module}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {perms.map((permission) => (
                  <div key={permission.codename} className="flex items-center justify-between gap-2">
                    <Label className="text-sm">{permission.name}</Label>
                    <Switch
                      checked={!!permDraft[permission.codename]}
                      onCheckedChange={(v) =>
                        setPermDraft((prev) => ({ ...prev, [permission.codename]: !!v }))
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>
          ))}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPermUser(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSavePermissions} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!roleUser} onOpenChange={(o) => !o && setRoleUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change role{roleUser ? ` — ${roleUser.username}` : ''}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-sm font-medium text-slate-700 mb-1 block">
                Display role <span className="text-xs text-slate-400">(controls sidebar access)</span>
              </Label>
              <Select value={rolePickDisplay} onValueChange={setRolePickDisplay}>
                <SelectTrigger>
                  <SelectValue placeholder="Select display role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cashier">Cashier — Sales & POS</SelectItem>
                  <SelectItem value="inventory_officer">Inventory Officer</SelectItem>
                  <SelectItem value="manufacturing_manager">Manufacturing Manager</SelectItem>
                  <SelectItem value="admin">Manager / Admin</SelectItem>
                  <SelectItem value="hr">HR</SelectItem>
                  <SelectItem value="tax">Tax Handler</SelectItem>
                  <SelectItem value="employee">Employee (self-service only)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium text-slate-700 mb-1 block">
                RBAC permission set <span className="text-xs text-slate-400">(advanced — leave on auto if unsure)</span>
              </Label>
              <Select value={rolePick} onValueChange={setRolePick}>
                <SelectTrigger>
                  <SelectValue placeholder="Select RBAC role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">(auto — determined by display role)</SelectItem>
                  {roles.map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {r.name} ({r.slug})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRoleUser(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveRole} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Users</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{users.length}</h3>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <UserPlus className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Active Users</p>
              <h3 className="text-3xl font-bold text-green-600 mt-2">{activeCount}</h3>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <Activity className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Admins</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{adminCount}</h3>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <Shield className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">RBAC roles</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{roles.length}</h3>
            </div>
            <div className="w-12 h-12 bg-orange-50 rounded-lg flex items-center justify-center">
              <SettingsIcon className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="border-slate-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>RBAC</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Login</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge className={roleColors[user.role] ?? 'bg-slate-100 text-slate-700'}>
                    {user.role.replace('_', ' ').toUpperCase()}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-slate-600">{user.raw.primary_role_slug ?? '—'}</TableCell>
                <TableCell>
                  <Badge className={user.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                    {user.status}
                  </Badge>
                </TableCell>
                <TableCell>{user.lastLogin}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setRoleUser(user.raw)}>
                      Role
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setPermUser(user.raw)}>
                      Permissions
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-6 border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent activity</h3>
        <p className="text-sm text-slate-500">User audit events are not configured for this deployment.</p>
      </Card>
    </div>
  );
};
