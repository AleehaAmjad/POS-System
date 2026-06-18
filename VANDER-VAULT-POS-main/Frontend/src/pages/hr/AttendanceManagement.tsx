import { Layout } from '@/components/layout/Layout';
import { Table } from '@/components/common/Table';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Calendar, Download, Filter, CheckCircle, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { attendanceAPI, hrAPI, unwrapResults } from '@/services/api';

type RowStatus = 'present' | 'late' | 'absent' | 'on-leave';

type AttendanceRow = {
  id: string;
  employeeId: number;
  employee: string;
  departmentId: string | number | null | undefined;
  departmentName: string;
  date: string;
  clockIn: string;
  clockOut: string;
  hours: string;
  status: RowStatus;
  logId: number | null;
  clockInInput: string;
  clockOutInput: string;
};

type LeaveTypeRow = {
  id: number;
  name: string;
};

type CorrectionRequestRow = {
  id: number;
  employee_name: string;
  emp_code: string;
  date: string;
  requested_check_in: string | null;
  requested_check_out: string | null;
  reason: string;
  status: string;
};

function todayISODate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatClockDisplay(t: string | null | undefined): string {
  if (!t) return '-';
  const s = String(t).slice(0, 5);
  const [hh, mm] = s.split(':').map((x) => Number(x));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return '-';
  const d = new Date(2000, 0, 1, hh, mm, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function hoursBetween(checkIn: string | null | undefined, checkOut: string | null | undefined): string {
  if (!checkIn || !checkOut) return '-';
  const parse = (x: string) => {
    const s = String(x).slice(0, 5);
    const [h, m] = s.split(':').map((n) => Number(n) || 0);
    return h * 60 + m;
  };
  let a = parse(checkIn);
  let b = parse(checkOut);
  let diff = b - a;
  if (diff < 0) diff += 24 * 60;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function deriveStatus(
  log: { is_present?: boolean; is_late?: boolean } | undefined,
  onApprovedLeave: boolean,
): RowStatus {
  if (onApprovedLeave && (!log || !log.is_present)) return 'on-leave';
  if (!log) return 'absent';
  if (log.is_present && log.is_late) return 'late';
  if (log.is_present) return 'present';
  return 'absent';
}

export default function AttendanceManagement() {
  const [attendanceData, setAttendanceData] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState(todayISODate());
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState<AttendanceRow | null>(null);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeRow[]>([]);
  const [approvedLeaves, setApprovedLeaves] = useState<
    { id?: number; employee?: number; from_date?: string; to_date?: string }[]
  >([]);
  const [correctionData, setCorrectionData] = useState({
    clockIn: '',
    clockOut: '',
    status: 'present' as RowStatus,
  });
  const [pendingCorrections, setPendingCorrections] = useState<CorrectionRequestRow[]>([]);

  const [pendingDept, setPendingDept] = useState<string>('all');
  const [pendingStatus, setPendingStatus] = useState<string>('all');
  const [appliedDept, setAppliedDept] = useState<string>('all');
  const [appliedStatus, setAppliedStatus] = useState<string>('all');

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [empRes, logRes, leaveRes, correctionRes] = await Promise.all([
        hrAPI.employees({ page_size: 500 }),
        attendanceAPI.logs({ date: selectedDate, page_size: 2000 }),
        attendanceAPI.leaveRequests({ status: 'approved', page_size: 500 }),
        attendanceAPI.correctionRequests({ status: 'pending', page_size: 200 }),
      ]);

      const employeesRaw = unwrapResults(empRes.data) as {
        id: number;
        full_name?: string;
        department?: number | string | null;
        department_name?: string;
        status?: string;
      }[];

      const employees = employeesRaw.filter(
        (e) => e.status === 'active' || e.status === 'on_leave',
      );

      const logs = unwrapResults(logRes.data) as {
        id?: number;
        employee?: number;
        date?: string;
        check_in?: string | null;
        check_out?: string | null;
        is_present?: boolean;
        is_late?: boolean;
      }[];

      const leaves = unwrapResults(leaveRes.data) as {
        id?: number;
        employee?: number;
        from_date?: string;
        to_date?: string;
      }[];
      setApprovedLeaves(leaves);
      setPendingCorrections(
        unwrapResults(correctionRes.data) as CorrectionRequestRow[],
      );
      try {
        const typesRes = await attendanceAPI.leaveTypes();
        setLeaveTypes(
          (unwrapResults(typesRes.data) as { id: number; name: string }[]).map((x) => ({
            id: Number(x.id),
            name: String(x.name ?? ''),
          }))
        );
      } catch {
        setLeaveTypes([]);
      }

      const byEmployeeLog = new Map<number, (typeof logs)[0]>();
      for (const log of logs) {
        if (log.employee != null) byEmployeeLog.set(Number(log.employee), log);
      }

      const onLeave = new Set<number>();
      for (const lr of leaves) {
        const from = String(lr.from_date || '');
        const to = String(lr.to_date || '');
        if (from && to && selectedDate >= from && selectedDate <= to && lr.employee != null) {
          onLeave.add(Number(lr.employee));
        }
      }

      const rows: AttendanceRow[] = employees.map((emp) => {
        const log = byEmployeeLog.get(emp.id);
        const onL = onLeave.has(emp.id);
        const status = deriveStatus(log, onL);
        const cin = log?.check_in ? String(log.check_in).slice(0, 5) : '';
        const cout = log?.check_out ? String(log.check_out).slice(0, 5) : '';
        return {
          id: log?.id != null ? `log-${log.id}` : `emp-${emp.id}`,
          employeeId: emp.id,
          employee: String(emp.full_name ?? ''),
          departmentId: emp.department,
          departmentName: String(emp.department_name ?? 'Unassigned'),
          date: selectedDate,
          clockIn: formatClockDisplay(log?.check_in),
          clockOut: formatClockDisplay(log?.check_out),
          hours: hoursBetween(log?.check_in, log?.check_out),
          status,
          logId: log?.id != null ? Number(log.id) : null,
          clockInInput: cin,
          clockOutInput: cout,
        };
      });

      setAttendanceData(rows);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to load attendance';
      setError(msg);
      setAttendanceData([]);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  useEffect(() => {
    if (showFilterModal) {
      setPendingDept(appliedDept);
      setPendingStatus(appliedStatus);
    }
  }, [showFilterModal, appliedDept, appliedStatus]);

  const departmentOptions = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of attendanceData) {
      const id = r.departmentId != null && r.departmentId !== '' ? String(r.departmentId) : 'none';
      const label = r.departmentName || 'Unassigned';
      m.set(id, label);
    }
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [attendanceData]);

  const displayRows = useMemo(() => {
    return attendanceData.filter((row) => {
      if (appliedDept !== 'all') {
        const rid = row.departmentId != null && row.departmentId !== '' ? String(row.departmentId) : 'none';
        if (rid !== appliedDept) return false;
      }
      if (appliedStatus !== 'all' && row.status !== appliedStatus) return false;
      return true;
    });
  }, [attendanceData, appliedDept, appliedStatus]);

  const summary = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    let onLeave = 0;
    for (const r of attendanceData) {
      if (r.status === 'present') present += 1;
      else if (r.status === 'late') late += 1;
      else if (r.status === 'on-leave') onLeave += 1;
      else absent += 1;
    }
    return { present, late, absent, onLeave };
  }, [attendanceData]);

  const handleExport = () => {
    const csvContent = [
      ['Attendance Report - ' + selectedDate],
      [''],
      ['Employee', 'Date', 'Clock In', 'Clock Out', 'Total Hours', 'Status'],
      ...displayRows.map((row) => [
        row.employee,
        row.date,
        row.clockIn,
        row.clockOut,
        row.hours,
        row.status,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${selectedDate}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const openCorrectionForRow = (row: AttendanceRow) => {
    setSelectedRow(row);
    setCorrectionData({
      clockIn: row.clockInInput,
      clockOut: row.clockOutInput,
      status: row.status === 'on-leave' ? 'on-leave' : row.status,
    });
    setShowCorrectionModal(true);
  };

  const handleEditCorrection = () => {
    if (displayRows.length === 0) {
      alert('No attendance rows to correct for the current filters.');
      return;
    }
    openCorrectionForRow(displayRows[0]);
  };

  const handleCorrectionAction = async (id: number, action: 'approve' | 'reject') => {
    try {
      await attendanceAPI.correctionRequestAction(id, { action });
      await loadAttendance();
      alert(`Correction request ${action === 'approve' ? 'approved' : 'rejected'}.`);
    } catch {
      alert('Could not update correction request.');
    }
  };

  const handleSaveCorrection = async () => {
    if (!selectedRow) return;
    if (correctionData.status === 'on-leave' && (!leaveTypes || leaveTypes.length === 0)) {
      alert('No leave types are configured. Create a leave type before marking attendance as leave.');
      return;
    }
    const isPresent = correctionData.status === 'present' || correctionData.status === 'late';
    const isLate = correctionData.status === 'late';
    const body: Record<string, unknown> = {
      is_present: correctionData.status === 'on-leave' ? false : isPresent,
      is_late: correctionData.status === 'on-leave' ? false : isLate,
      source: 'manual',
      notes: correctionData.status,
    };
    if (correctionData.clockIn) body.check_in = `${correctionData.clockIn}:00`;
    else body.check_in = null;
    if (correctionData.clockOut) body.check_out = `${correctionData.clockOut}:00`;
    else body.check_out = null;

    try {
      if (correctionData.status === 'on-leave') {
        const existingLeave = approvedLeaves.find(
          (leave) =>
            Number(leave.employee) === selectedRow.employeeId &&
            Boolean(leave.from_date && leave.to_date && selectedDate >= leave.from_date && selectedDate <= leave.to_date)
        );
        if (!existingLeave) {
          const leaveType = leaveTypes ? leaveTypes[0] : null;
          if (!leaveType) {
            alert('No leave types are configured. Create a leave type before marking attendance as leave.');
            return;
          }
          const leaveRes = await attendanceAPI.leaveRequests({
            employee: selectedRow.employeeId,
            status: 'approved',
            page_size: 500,
          });
          const alreadyApproved = (unwrapResults(leaveRes.data) as typeof approvedLeaves).find(
            (leave) =>
              Number(leave.employee) === selectedRow.employeeId &&
              Boolean(leave.from_date && leave.to_date && selectedDate >= leave.from_date && selectedDate <= leave.to_date)
          );
          if (!alreadyApproved) {
            const { data } = await attendanceAPI.createLeaveRequest({
              employee: selectedRow.employeeId,
              leave_type: leaveType.id,
              from_date: selectedDate,
              to_date: selectedDate,
              days: 1,
              reason: 'Attendance correction marked as leave',
            });
            if (data?.id) {
              await attendanceAPI.leaveRequestAction(data.id, { action: 'approve' });
            }
          }
        }
      }
      if (selectedRow.logId != null) {
        await attendanceAPI.updateLog(selectedRow.logId, body);
      } else {
        await attendanceAPI.createLog({
          employee: selectedRow.employeeId,
          date: selectedDate,
          ...body,
        });
      }
      setShowCorrectionModal(false);
      await loadAttendance();
      alert('Attendance correction saved successfully!');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to save attendance';
      alert(msg);
    }
  };

  const columns = [
    { header: 'Employee', accessor: 'employee' },
    { header: 'Date', accessor: 'date' },
    { header: 'Clock In', accessor: 'clockIn' },
    { header: 'Clock Out', accessor: 'clockOut' },
    { header: 'Total Hours', accessor: 'hours' },
    {
      header: 'Status',
      accessor: 'status',
      cell: (value: string) => {
        const variants: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
          present: 'success',
          late: 'warning',
          absent: 'danger',
          'on-leave': 'info',
        };
        return <Badge variant={variants[value] || 'danger'}>{value}</Badge>;
      },
    },
  ];

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Attendance Management</h1>
            <p className="text-gray-600">Track and manage employee attendance</p>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" icon={Filter} onClick={() => setShowFilterModal(true)}>Filters</Button>
            <Button variant="secondary" icon={Download} onClick={handleExport}>Export</Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Present Today</p>
            <p className="text-2xl text-green-600">{summary.present}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Late</p>
            <p className="text-2xl text-yellow-600">{summary.late}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Absent</p>
            <p className="text-2xl text-red-600">{summary.absent}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">On Leave</p>
            <p className="text-2xl text-blue-600">{summary.onLeave}</p>
          </div>
        </div>

        {error && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{error}</p>
        )}

        {pendingCorrections.length > 0 && (
          <div className="bg-white rounded-lg border border-orange-200 p-4">
            <h2 className="text-gray-900 mb-3">Pending Attendance Correction Requests ({pendingCorrections.length})</h2>
            <div className="space-y-3">
              {pendingCorrections.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-3 border border-gray-100 rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {req.employee_name} ({req.emp_code})
                    </p>
                    <p className="text-xs text-gray-600">
                      Date: {req.date} | In: {req.requested_check_in?.slice(0, 5) || '-'} | Out:{' '}
                      {req.requested_check_out?.slice(0, 5) || '-'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{req.reason}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="primary" size="sm" icon={CheckCircle} onClick={() => void handleCorrectionAction(req.id, 'approve')}>
                      Approve
                    </Button>
                    <Button variant="secondary" size="sm" icon={XCircle} onClick={() => void handleCorrectionAction(req.id, 'reject')}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Date Filter */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-4">
            <Calendar className="w-5 h-5 text-gray-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <Button variant="primary" onClick={() => void loadAttendance()} disabled={loading}>
              View Attendance
            </Button>
            <Button variant="secondary" onClick={handleEditCorrection}>Edit Correction</Button>
          </div>
        </div>

        {/* Attendance Table */}
        <div className="bg-white rounded-lg border border-gray-200">
          {loading ? (
            <p className="p-4 text-sm text-gray-600">Loading attendance…</p>
          ) : displayRows.length === 0 ? (
            <p className="p-4 text-sm text-gray-600">No rows to display for this date or filters.</p>
          ) : (
            <Table columns={columns} data={displayRows} />
          )}
        </div>

        {/* Correction Modal */}
        <Modal isOpen={showCorrectionModal} onClose={() => setShowCorrectionModal(false)} title="Edit Attendance Correction">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Select Employee</label>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={selectedRow?.employeeId ?? ''}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  const row = displayRows.find((r) => r.employeeId === id);
                  if (row) openCorrectionForRow(row);
                }}
              >
                {displayRows.map((emp) => (
                  <option key={emp.employeeId} value={emp.employeeId}>
                    {emp.employee}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Clock In Time</label>
              <input
                type="time"
                value={correctionData.clockIn}
                onChange={(e) => setCorrectionData({ ...correctionData, clockIn: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Clock Out Time</label>
              <input
                type="time"
                value={correctionData.clockOut}
                onChange={(e) => setCorrectionData({ ...correctionData, clockOut: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Status</label>
              <select
                value={correctionData.status}
                onChange={(e) =>
                  setCorrectionData({ ...correctionData, status: e.target.value as RowStatus })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
                <option value="on-leave">On Leave</option>
              </select>
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowCorrectionModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => void handleSaveCorrection()}>Save Correction</Button>
            </div>
          </div>
        </Modal>

        {/* Filter Modal */}
        <Modal isOpen={showFilterModal} onClose={() => setShowFilterModal(false)} title="Filter Attendance">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Department</label>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                value={pendingDept}
                onChange={(e) => setPendingDept(e.target.value)}
              >
                <option value="all">All Departments</option>
                {departmentOptions.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Status</label>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                value={pendingStatus}
                onChange={(e) => setPendingStatus(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
                <option value="on-leave">On Leave</option>
              </select>
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowFilterModal(false)}>Cancel</Button>
              <Button
                variant="primary"
                onClick={() => {
                  setAppliedDept(pendingDept);
                  setAppliedStatus(pendingStatus);
                  setShowFilterModal(false);
                }}
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  );
}
