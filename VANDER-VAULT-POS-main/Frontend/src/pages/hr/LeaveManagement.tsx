import { Layout } from '@/components/layout/Layout';
import { Table } from '@/components/common/Table';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { CheckCircle, XCircle, Settings } from 'lucide-react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Modal } from '@/components/common/Modal';
import { attendanceAPI, hrAPI, unwrapResults } from '@/services/api';

type LeaveTypeRow = {
  id: number;
  name: string;
  max_days_yearly: number;
  is_paid: boolean;
  carry_forward: boolean;
};

type LeaveReqRow = {
  id: number;
  employee: string;
  type: string;
  leave_type: number;
  startDate: string;
  endDate: string;
  days: number;
  status: string;
  reason: string;
  isPaid: boolean;
};

export default function LeaveManagement() {
  const [leaveRequests, setLeaveRequests] = useState<LeaveReqRow[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeRow[]>([]);
  const [balanceRows, setBalanceRows] = useState<
    { id: number; employee_name: string; leave_type_name: string; year: number; allocated: number; used: number; remaining: number }[]
  >([]);
  const [onLeaveToday, setOnLeaveToday] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [settingsDraft, setSettingsDraft] = useState<LeaveTypeRow[]>([]);
  const [savingTypes, setSavingTypes] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, typesRes, reqRes, balRes] = await Promise.allSettled([
        hrAPI.dashboardStats(),
        attendanceAPI.leaveTypes(),
        attendanceAPI.leaveRequests({ page_size: 400, ...(statusFilter !== 'all' ? { status: statusFilter } : {}) }),
        attendanceAPI.leaveBalances({ page_size: 200 }),
      ]);

      if (dashRes.status === 'fulfilled') {
        setOnLeaveToday(Number(dashRes.value.data?.on_leave_today ?? 0));
      } else {
        setOnLeaveToday(0);
      }

      let typesList: LeaveTypeRow[] = [];
      if (typesRes.status === 'fulfilled') {
        typesList = unwrapResults(typesRes.value.data) as LeaveTypeRow[];
        setLeaveTypes(typesList);
      } else {
        setLeaveTypes([]);
      }
      const paidMap = new Map(typesList.map((t) => [t.id, t.is_paid]));

      if (reqRes.status === 'fulfilled') {
        const raw = unwrapResults(reqRes.value.data) as {
          id: number;
          employee_name?: string;
          leave_type_name?: string;
          leave_type: number;
          from_date: string;
          to_date: string;
          days: number;
          status: string;
          reason?: string;
        }[];
        setLeaveRequests(
          raw.map((r) => ({
            id: r.id,
            employee: r.employee_name || '—',
            type: r.leave_type_name || '—',
            leave_type: r.leave_type,
            startDate: r.from_date,
            endDate: r.to_date,
            days: r.days,
            status: r.status,
            reason: r.reason || '',
            isPaid: paidMap.get(r.leave_type) ?? true,
          }))
        );
      } else {
        setLeaveRequests([]);
        setError('Could not load leave requests.');
      }

      if (balRes.status === 'fulfilled') {
        const b = unwrapResults(balRes.value.data) as typeof balanceRows;
        setBalanceRows(b.slice(0, 80));
      } else {
        setBalanceRows([]);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (showSettingsModal && leaveTypes.length) {
      setSettingsDraft(leaveTypes.map((t) => ({ ...t })));
    }
  }, [showSettingsModal, leaveTypes]);

  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;

  const summary = useMemo(() => {
    const pending = leaveRequests.filter((r) => r.status === 'pending').length;
    const approvedMonth = leaveRequests.filter((r) => {
      if (r.status !== 'approved') return false;
      const d = new Date(r.startDate);
      return d.getFullYear() === y && d.getMonth() + 1 === m;
    }).length;
    const rejected = leaveRequests.filter((r) => r.status === 'rejected').length;
    return { pending, approvedMonth, rejected };
  }, [leaveRequests, y, m]);

  const handleApprove = async (id: number) => {
    try {
      await attendanceAPI.leaveRequestAction(id, { action: 'approve' });
      await loadAll();
    } catch {
      alert('Approve failed. Check permissions or request status.');
    }
  };

  const handleReject = async (id: number) => {
    const reason = window.prompt('Reason for rejection:');
    if (reason == null) return;
    try {
      await attendanceAPI.leaveRequestAction(id, { action: 'reject', rejection_reason: reason });
      await loadAll();
    } catch {
      alert('Reject failed.');
    }
  };

  const handleSaveSettings = async () => {
    setSavingTypes(true);
    try {
      for (const t of settingsDraft) {
        await attendanceAPI.updateLeaveType(t.id, {
          name: t.name,
          max_days_yearly: t.max_days_yearly,
          is_paid: t.is_paid,
          carry_forward: t.carry_forward,
        });
      }
      setShowSettingsModal(false);
      await loadAll();
    } catch {
      alert('Could not save leave types.');
    } finally {
      setSavingTypes(false);
    }
  };

  const columns = [
    { header: 'Employee', accessor: 'employee' },
    { header: 'Leave Type', accessor: 'type' },
    { header: 'Start', accessor: 'startDate' },
    { header: 'End', accessor: 'endDate' },
    {
      header: 'Days',
      accessor: 'days',
      cell: (value: number, row: LeaveReqRow) => (
        <span className={!row.isPaid ? 'text-red-600' : 'text-gray-900'}>
          {value}
        </span>
      ),
    },
    {
      header: 'Paid policy',
      accessor: 'isPaid',
      cell: (value: boolean) => (
        <Badge variant={value ? 'success' : 'danger'}>{value ? 'Paid type' : 'Unpaid type'}</Badge>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (value: string) => {
        const variants: Record<string, 'warning' | 'success' | 'danger'> = {
          pending: 'warning',
          approved: 'success',
          rejected: 'danger',
        };
        return <Badge variant={variants[value] || 'warning'}>{value}</Badge>;
      },
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_: number, row: LeaveReqRow) =>
        row.status === 'pending' ? (
          <div className="flex gap-2">
            <button
              type="button"
              className="p-1 text-green-600 hover:bg-green-50 rounded"
              onClick={() => handleApprove(row.id)}
              title="Approve"
            >
              <CheckCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              className="p-1 text-red-600 hover:bg-red-50 rounded"
              onClick={() => handleReject(row.id)}
              title="Reject"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
  ];

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Leave Management</h1>
            <p className="text-gray-600">Approve or reject employee leave requests (database)</p>
          </div>
          <Button variant="secondary" icon={Settings} onClick={() => setShowSettingsModal(true)}>
            Leave types
          </Button>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {loading && <p className="text-sm text-gray-500">Loading…</p>}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm text-blue-900 mb-2">Leave policy</h3>
          <p className="text-xs text-blue-800">
            Allocations and balances are stored per employee and leave type. Edit yearly limits under{' '}
            <strong>Leave types</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Pending (loaded)</p>
            <p className="text-2xl text-orange-600">{summary.pending}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Approved this month (by start date)</p>
            <p className="text-2xl text-green-600">{summary.approvedMonth}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Rejected (loaded)</p>
            <p className="text-2xl text-red-600">{summary.rejected}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">On leave (HR status)</p>
            <p className="text-2xl text-blue-600">{onLeaveToday}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-gray-900">Leave requests</h3>
              <select
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              >
                <option value="all">All status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
          <Table columns={columns} data={leaveRequests} />
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Leave balances</h3>
          <p className="text-sm text-gray-600 mb-4">From attendance leave-balances API</p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2">Employee</th>
                  <th className="text-left py-2 px-2">Type</th>
                  <th className="text-left py-2 px-2">Year</th>
                  <th className="text-right py-2 px-2">Allocated</th>
                  <th className="text-right py-2 px-2">Used</th>
                  <th className="text-right py-2 px-2">Remaining</th>
                </tr>
              </thead>
              <tbody>
                {balanceRows.map((b) => (
                  <tr key={b.id} className="border-b border-gray-100">
                    <td className="py-2 px-2">{b.employee_name}</td>
                    <td className="py-2 px-2">{b.leave_type_name}</td>
                    <td className="py-2 px-2">{b.year}</td>
                    <td className="py-2 px-2 text-right">{b.allocated}</td>
                    <td className="py-2 px-2 text-right">{b.used}</td>
                    <td className="py-2 px-2 text-right">{b.remaining}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {balanceRows.length === 0 && !loading && (
              <p className="text-sm text-gray-500 py-4">No balance rows returned.</p>
            )}
          </div>
        </div>

        <Modal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)} title="Leave types (database)">
          <div className="space-y-4 max-h-[70vh] overflow-y-auto">
            <p className="text-sm text-gray-600">Adjust yearly caps; changes apply to future balance calculations.</p>
            {settingsDraft.map((t) => (
              <div key={t.id} className="border border-gray-200 rounded-lg p-3 space-y-2">
                <label className="block text-xs text-gray-500">Name</label>
                <input
                  className="w-full px-3 py-2 border rounded-lg"
                  value={t.name}
                  onChange={(e) =>
                    setSettingsDraft((prev) => prev.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x)))
                  }
                />
                <label className="block text-xs text-gray-500">Max days / year</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border rounded-lg"
                  value={t.max_days_yearly}
                  onChange={(e) =>
                    setSettingsDraft((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, max_days_yearly: Number(e.target.value) } : x))
                    )
                  }
                />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={t.is_paid}
                    onChange={(e) =>
                      setSettingsDraft((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, is_paid: e.target.checked } : x))
                      )
                    }
                  />
                  Paid leave
                </label>
              </div>
            ))}
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowSettingsModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSaveSettings} disabled={savingTypes}>
                {savingTypes ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  );
}
