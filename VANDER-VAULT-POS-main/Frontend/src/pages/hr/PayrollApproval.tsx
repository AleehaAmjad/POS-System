import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { CheckCircle, XCircle, Eye, ChevronDown } from 'lucide-react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Modal } from '@/components/common/Modal';
import { useNavigate } from 'react-router-dom';
import { payrollAPI, unwrapResults } from '@/services/api';

type RunListItem = {
  id: number;
  month: number;
  year: number;
  status: string;
  created_by_name?: string;
  total_net?: string | number;
  employee_count?: number;
};

type EntryRow = {
  id: number;
  employee_name?: string;
  emp_code?: string;
  department_name?: string | null;
  gross_salary?: string | number;
  net_salary?: string | number;
};

type RunDetail = {
  id: number;
  month: number;
  year: number;
  status: string;
  notes?: string;
  created_by_name?: string;
  created_at?: string;
  entries?: EntryRow[];
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function num(v: string | number | null | undefined): number {
  if (v == null || v === '') return 0;
  return Number(v);
}

export default function PayrollApproval() {
  const navigate = useNavigate();
  const [pendingRuns, setPendingRuns] = useState<RunListItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [runDetail, setRunDetail] = useState<RunDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadPending = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await payrollAPI.runs({ status: 'pending_approval', page_size: 50 });
      const rows = unwrapResults(data) as RunListItem[];
      setPendingRuns(rows);
      setSelectedId((prev) => {
        if (rows.length === 0) return null;
        if (prev != null && rows.some((r) => r.id === prev)) return prev;
        return rows[0].id;
      });
      if (rows.length === 0) {
        setRunDetail(null);
      }
    } catch {
      setPendingRuns([]);
      setError('Could not load payroll runs awaiting approval.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, []);

  useEffect(() => {
    if (selectedId == null) {
      setRunDetail(null);
      return;
    }
    let c = false;
    (async () => {
      setDetailLoading(true);
      try {
        const { data } = await payrollAPI.run(selectedId);
        if (!c) setRunDetail(data as RunDetail);
      } catch {
        if (!c) setRunDetail(null);
      } finally {
        if (!c) setDetailLoading(false);
      }
    })();
    return () => {
      c = true;
    };
  }, [selectedId]);

  const totals = useMemo(() => {
    const entries = runDetail?.entries || [];
    let gross = 0;
    let net = 0;
    for (const e of entries) {
      gross += num(e.gross_salary);
      net += num(e.net_salary);
    }
    const byDept = new Map<string, { employees: number; amount: number }>();
    for (const e of entries) {
      const d = e.department_name || 'Unassigned';
      const cur = byDept.get(d) || { employees: 0, amount: 0 };
      cur.employees += 1;
      cur.amount += num(e.net_salary);
      byDept.set(d, cur);
    }
    return { gross, net, count: entries.length, byDept: [...byDept.entries()].sort((a, b) => a[0].localeCompare(b[0])) };
  }, [runDetail]);

  const periodLabel = runDetail
    ? `${MONTH_NAMES[(runDetail.month || 1) - 1] || runDetail.month} ${runDetail.year}`
    : '';

  const handleApprove = async () => {
    if (!selectedId) return;
    try {
      await payrollAPI.approveRun(selectedId, { action: 'approve', notes: '' });
      setShowModal(false);
      await loadPending();
      navigate('/hr/dashboard');
    } catch {
      alert('Approval failed. Ensure the run is still pending approval.');
    }
  };

  const handleReject = async () => {
    if (!selectedId) return;
    if (!rejectionReason.trim()) {
      alert('Please provide a reason for rejection.');
      return;
    }
    try {
      await payrollAPI.approveRun(selectedId, { action: 'reject', notes: rejectionReason });
      setRejectModal(false);
      setRejectionReason('');
      await loadPending();
      navigate('/hr/payroll/draft');
    } catch {
      alert('Reject failed.');
    }
  };

  const st = runDetail?.status || '';

  return (
    <Layout userRole="hr">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-gray-900 mb-1">Payroll approval</h1>
          <p className="text-gray-600">Review runs submitted for approval (from payroll API)</p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {loading && <p className="text-sm text-gray-500">Loading…</p>}

        {!loading && pendingRuns.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 text-gray-700">
            <p className="mb-2">No payroll runs are waiting for approval.</p>
            <Button variant="secondary" onClick={() => navigate('/hr/payroll/draft')}>
              Open payroll draft
            </Button>
          </div>
        )}

        {pendingRuns.length > 0 && (
          <>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <label className="block text-sm text-gray-600 mb-1">Select run</label>
              <div className="relative">
                <select
                  className="w-full appearance-none px-4 py-2 border border-gray-300 rounded-lg bg-white"
                  value={selectedId ?? ''}
                  onChange={(e) => setSelectedId(Number(e.target.value))}
                >
                  {pendingRuns.map((r) => (
                    <option key={r.id} value={r.id}>
                      {MONTH_NAMES[(r.month || 1) - 1]} {r.year} — {r.employee_count ?? '?'} employees (PKR{' '}
                      {num(r.total_net).toLocaleString()} net)
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {detailLoading && <p className="text-sm text-gray-500">Loading run details…</p>}

            {runDetail && !detailLoading && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <p className="text-sm text-gray-600 mb-1">Employees in run</p>
                    <p className="text-3xl text-blue-600 mb-2">{totals.count}</p>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <p className="text-sm text-gray-600 mb-1">Gross payroll</p>
                    <p className="text-3xl text-green-600 mb-2">PKR {totals.gross.toLocaleString()}</p>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <p className="text-sm text-gray-600 mb-1">Net payroll</p>
                    <p className="text-3xl text-purple-600 mb-2">PKR {totals.net.toLocaleString()}</p>
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h2 className="text-gray-900 mb-4">Payroll details</h2>
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">Period</span>
                      <span className="text-gray-900">{periodLabel}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">Status</span>
                      <Badge variant={st === 'approved' ? 'success' : st === 'rejected' ? 'danger' : 'warning'}>
                        {st.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">Created by</span>
                      <span className="text-gray-900">{runDetail.created_by_name || '—'}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-600">Created</span>
                      <span className="text-gray-900">
                        {runDetail.created_at ? new Date(runDetail.created_at).toLocaleString() : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h2 className="text-gray-900 mb-4">Net payroll by department</h2>
                  <div className="space-y-3">
                    {totals.byDept.map(([dept, v]) => (
                      <div key={dept} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                        <div>
                          <p className="text-gray-900">{dept}</p>
                          <p className="text-sm text-gray-500">{v.employees} line(s)</p>
                        </div>
                        <p className="text-gray-900">PKR {v.amount.toLocaleString()}</p>
                      </div>
                    ))}
                    {totals.byDept.length === 0 && <p className="text-sm text-gray-500">No entries on this run.</p>}
                  </div>
                </div>

                {st === 'pending_approval' && (
                  <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h3 className="text-gray-900 mb-4">Actions</h3>
                    <div className="flex flex-wrap gap-4">
                      <Button variant="secondary" icon={Eye} onClick={() => navigate('/hr/payroll/draft')}>
                        Payroll draft screen
                      </Button>
                      <Button variant="success" icon={CheckCircle} onClick={() => setShowModal(true)}>
                        Approve payroll
                      </Button>
                      <Button variant="danger" icon={XCircle} onClick={() => setRejectModal(true)}>
                        Reject (return to draft)
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Confirm payroll approval">
          <div className="space-y-4">
            <p className="text-gray-600">
              Approve payroll for <strong>{periodLabel}</strong>? Net total PKR {totals.net.toLocaleString()} across{' '}
              {totals.count} employees.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleApprove}>
                Confirm approval
              </Button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={rejectModal} onClose={() => setRejectModal(false)} title="Reject payroll">
          <div className="space-y-4">
            <label className="block text-sm text-gray-700 mb-2">Reason (stored as run notes)</label>
            <textarea
              rows={4}
              placeholder="Please provide a reason..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setRejectModal(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleReject}>
                Reject payroll
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  );
}
