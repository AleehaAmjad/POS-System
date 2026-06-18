import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Mail, Phone, MapPin, Calendar, DollarSign, Edit, Clock } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { attendanceAPI, hrAPI, payrollAPI, unwrapResults } from '@/services/api';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

type SalaryStructure = {
  basic_salary?: string | number;
  house_allowance?: string | number;
  transport?: string | number;
  medical?: string | number;
  other_allowances?: string | number;
  provident_fund_pct?: string | number;
  eobi?: string | number;
  effective_from?: string;
} | null;

type EmployeeDetail = {
  id: number;
  emp_code?: string;
  full_name?: string;
  cnic?: string;
  email?: string;
  phone?: string;
  department_name?: string;
  designation_name?: string;
  branch_name?: string;
  joining_date?: string;
  status?: string;
  salary_structure?: SalaryStructure;
};

type AttendanceLog = {
  date?: string;
  check_in?: string | null;
  check_out?: string | null;
  is_present?: boolean;
  is_late?: boolean;
};

type LeaveRequest = {
  id: number;
  leave_type_name?: string;
  from_date?: string;
  to_date?: string;
  days?: number;
  status?: string;
};

type LeaveBalanceRow = {
  leave_type_name?: string;
  allocated?: number;
  used?: number;
  remaining?: number;
};

type PayrollHistoryRow = {
  key: string;
  monthLabel: string;
  basicSalary: number;
  allowances: number;
  grossSalary: number;
  deductions: number;
  netSalary: number;
  status: string;
};

type TaxHistoryRow = {
  key: string;
  monthLabel: string;
  grossIncome: number;
  taxableIncome: number;
  incomeTax: number;
  eobi: number;
  totalTax: number;
};

type MonthRow = {
  date: string;
  status: 'present' | 'absent' | 'leave' | 'weekend' | 'late';
  checkIn: string;
  checkOut: string;
  hours: number;
};

type YearSummaryRow = {
  month: string;
  present: number;
  absent: number;
  leave: number;
  late: number;
  totalDays: number;
};

function initials(name: string | undefined): string {
  if (!name) return '?';
  const p = name.trim().split(/\s+/);
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function formatPkr(n: number | string | undefined): string {
  const v = Number(n);
  if (Number.isNaN(v)) return 'PKR 0';
  return `PKR ${v.toLocaleString()}`;
}

function formatDate(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatClockDisplay(t: string | null | undefined): string {
  if (!t) return '-';
  const s = String(t).slice(0, 5);
  const [hh, mm] = s.split(':').map((x) => Number(x));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return '-';
  const d = new Date(2000, 0, 1, hh, mm, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function hoursBetween(checkIn: string | null | undefined, checkOut: string | null | undefined): number {
  if (!checkIn || !checkOut) return 0;
  const parse = (x: string) => {
    const s = String(x).slice(0, 5);
    const [h, m] = s.split(':').map((n) => Number(n) || 0);
    return h * 60 + m;
  };
  let a = parse(checkIn);
  let b = parse(checkOut);
  let diff = b - a;
  if (diff < 0) diff += 24 * 60;
  return diff / 60;
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function dateOnOrBetween(isoDay: string, fromIso: string, toIso: string): boolean {
  return isoDay >= fromIso && isoDay <= toIso;
}

function isWeekendDate(y: number, m: number, d: number): boolean {
  const wd = new Date(y, m - 1, d).getDay();
  return wd === 0 || wd === 6;
}

function buildMonthRows(
  year: number,
  month: number,
  logs: AttendanceLog[],
  approvedLeaves: LeaveRequest[],
): MonthRow[] {
  const logByDate = new Map<string, AttendanceLog>();
  for (const l of logs) {
    if (l.date) logByDate.set(String(l.date).slice(0, 10), l);
  }
  const dim = daysInMonth(year, month);
  const rows: MonthRow[] = [];
  for (let d = 1; d <= dim; d++) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const weekend = isWeekendDate(year, month, d);
    const log = logByDate.get(iso);
    const onLeave = approvedLeaves.some(
      (lr) =>
        lr.status === 'approved' &&
        lr.from_date &&
        lr.to_date &&
        dateOnOrBetween(iso, String(lr.from_date).slice(0, 10), String(lr.to_date).slice(0, 10)),
    );

    if (weekend && !log) {
      rows.push({ date: iso, status: 'weekend', checkIn: '-', checkOut: '-', hours: 0 });
      continue;
    }
    if (log) {
      const ci = formatClockDisplay(log.check_in);
      const co = formatClockDisplay(log.check_out);
      const hrs = hoursBetween(log.check_in, log.check_out);
      if (log.is_present && log.is_late) {
        rows.push({ date: iso, status: 'late', checkIn: ci, checkOut: co, hours: hrs });
      } else if (log.is_present) {
        rows.push({ date: iso, status: 'present', checkIn: ci, checkOut: co, hours: hrs });
      } else if (onLeave) {
        rows.push({ date: iso, status: 'leave', checkIn: '-', checkOut: '-', hours: 0 });
      } else {
        rows.push({ date: iso, status: 'absent', checkIn: '-', checkOut: '-', hours: 0 });
      }
      continue;
    }
    if (onLeave) {
      rows.push({ date: iso, status: 'leave', checkIn: '-', checkOut: '-', hours: 0 });
    } else if (weekend) {
      rows.push({ date: iso, status: 'weekend', checkIn: '-', checkOut: '-', hours: 0 });
    } else {
      rows.push({ date: iso, status: 'absent', checkIn: '-', checkOut: '-', hours: 0 });
    }
  }
  return rows;
}

function summarizeYearMonth(
  year: number,
  month: number,
  logs: AttendanceLog[],
  approvedLeaves: LeaveRequest[],
): { present: number; absent: number; leave: number; late: number; totalDays: number } {
  const rows = buildMonthRows(year, month, logs, approvedLeaves);
  let present = 0;
  let absent = 0;
  let leave = 0;
  let late = 0;
  let workish = 0;
  for (const r of rows) {
    if (r.status === 'weekend') continue;
    workish++;
    if (r.status === 'present') present++;
    else if (r.status === 'late') late++;
    else if (r.status === 'leave') leave++;
    else if (r.status === 'absent') absent++;
  }
  return { present, absent, leave, late, totalDays: workish };
}

export default function EmployeeProfile() {
  const navigate = useNavigate();
  const { id } = useParams();
  const empId = Number(id);
  const now = new Date();
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedMonth, setSelectedMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
  );
  const [selectedYear, setSelectedYear] = useState(String(now.getFullYear()));

  const [employee, setEmployee] = useState<EmployeeDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingEmployee, setLoadingEmployee] = useState(true);

  const [monthLogs, setMonthLogs] = useState<AttendanceLog[]>([]);
  const [yearLeaves, setYearLeaves] = useState<LeaveRequest[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalanceRow[]>([]);
  const [payrollHistory, setPayrollHistory] = useState<PayrollHistoryRow[]>([]);
  const [taxHistory, setTaxHistory] = useState<TaxHistoryRow[]>([]);
  const [tabLoading, setTabLoading] = useState(false);

  const tabs = ['profile', 'attendance', 'leaves', 'payroll', 'taxes'];

  const yearOptions = useMemo(() => {
    const y = now.getFullYear();
    const out: number[] = [];
    for (let i = y + 1; i >= y - 5; i--) out.push(i);
    return out;
  }, [now]);

  const loadEmployee = useCallback(async () => {
    if (!id || Number.isNaN(empId)) {
      setLoadError('Invalid employee');
      setLoadingEmployee(false);
      return;
    }
    setLoadingEmployee(true);
    setLoadError(null);
    try {
      const { data } = await hrAPI.employee(empId);
      setEmployee(data as EmployeeDetail);
    } catch {
      setLoadError('Could not load employee.');
      setEmployee(null);
    } finally {
      setLoadingEmployee(false);
    }
  }, [empId, id]);

  useEffect(() => {
    void loadEmployee();
  }, [loadEmployee]);

  const ym = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map((x) => Number(x));
    return { y: y || now.getFullYear(), m: m || now.getMonth() + 1 };
  }, [selectedMonth, now]);

  const yearNum = Number(selectedYear) || now.getFullYear();

  useEffect(() => {
    if (!employee?.id) return;
    let cancelled = false;
    (async () => {
      setTabLoading(true);
      try {
        const [logRes, leaveRes, balRes] = await Promise.all([
          attendanceAPI.logs({ employee: employee.id, month: ym.m, year: ym.y, page_size: 400 }),
          attendanceAPI.leaveRequests({ employee: employee.id, page_size: 500 }),
          attendanceAPI.leaveBalances({ employee: employee.id, year: yearNum, page_size: 100 }),
        ]);
        if (cancelled) return;
        setMonthLogs(unwrapResults(logRes.data) as AttendanceLog[]);
        setYearLeaves(unwrapResults(leaveRes.data) as LeaveRequest[]);
        setLeaveBalances(unwrapResults(balRes.data) as LeaveBalanceRow[]);

        const runsRes = await payrollAPI.runs({ year: yearNum, page_size: 100 });
        const runs = unwrapResults(runsRes.data) as { id: number }[];
        const payrollRows: PayrollHistoryRow[] = [];
        const taxRows: TaxHistoryRow[] = [];
        for (const r of runs) {
          try {
            const { data } = await payrollAPI.run(r.id);
            const d = data as {
              month?: number;
              year?: number;
              status?: string;
              entries?: Record<string, unknown>[];
            };
            const ent = (d.entries || []).find((e) => Number(e.employee) === employee.id);
            if (!ent) continue;
            const house = Number(ent.house_allowance ?? 0);
            const transport = Number(ent.transport ?? 0);
            const medical = Number(ent.medical ?? 0);
            const otherA = Number(ent.other_allowances ?? 0);
            const allowances = house + transport + medical + otherA;
            const basic = Number(ent.basic_salary ?? 0);
            const gross = Number(ent.gross_salary ?? 0);
            const ded = Number(ent.total_deductions ?? 0);
            const net = Number(ent.net_salary ?? 0);
            const it = Number(ent.income_tax ?? 0);
            const eobi = Number(ent.eobi ?? 0);
            const mo = d.month || 1;
            const yr = d.year || yearNum;
            const label = `${MONTH_NAMES[mo - 1] || mo} ${yr}`;
            const key = `${yr}-${mo}`;
            payrollRows.push({
              key,
              monthLabel: label,
              basicSalary: basic,
              allowances,
              grossSalary: gross,
              deductions: ded,
              netSalary: net,
              status: String(d.status || 'draft'),
            });
            taxRows.push({
              key,
              monthLabel: label,
              grossIncome: gross,
              taxableIncome: Math.max(0, gross - eobi),
              incomeTax: it,
              eobi,
              totalTax: it + eobi,
            });
          } catch {
            /* skip run */
          }
        }
        payrollRows.sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
        taxRows.sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
        if (!cancelled) {
          setPayrollHistory(payrollRows);
          setTaxHistory(taxRows);
        }
      } catch {
        if (!cancelled) {
          setMonthLogs([]);
          setYearLeaves([]);
          setLeaveBalances([]);
          setPayrollHistory([]);
          setTaxHistory([]);
        }
      } finally {
        if (!cancelled) setTabLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [employee?.id, ym.m, ym.y, yearNum]);

  const approvedLeavesAll = useMemo(
    () => yearLeaves.filter((l) => l.status === 'approved'),
    [yearLeaves],
  );

  const [yearlyRows, setYearlyRows] = useState<YearSummaryRow[]>([]);

  useEffect(() => {
    if (!employee?.id) return;
    let cancelled = false;
    (async () => {
      const summaries: YearSummaryRow[] = [];
      for (let m = 1; m <= 12; m++) {
        try {
          const { data } = await attendanceAPI.logs({
            employee: employee.id,
            month: m,
            year: yearNum,
            page_size: 400,
          });
          if (cancelled) return;
          const logs = unwrapResults(data) as AttendanceLog[];
          const s = summarizeYearMonth(yearNum, m, logs, approvedLeavesAll);
          summaries.push({
            month: MONTH_NAMES[m - 1],
            ...s,
          });
        } catch {
          summaries.push({
            month: MONTH_NAMES[m - 1],
            present: 0,
            absent: 0,
            leave: 0,
            late: 0,
            totalDays: 0,
          });
        }
      }
      if (!cancelled) setYearlyRows(summaries);
    })();
    return () => {
      cancelled = true;
    };
  }, [employee?.id, yearNum, approvedLeavesAll]);

  const monthlyRows = useMemo(
    () => buildMonthRows(ym.y, ym.m, monthLogs, approvedLeavesAll),
    [ym.y, ym.m, monthLogs, approvedLeavesAll],
  );

  const leaveTotals = useMemo(() => {
    let allocated = 0;
    let used = 0;
    let remaining = 0;
    for (const b of leaveBalances) {
      allocated += Number(b.allocated ?? 0);
      used += Number(b.used ?? 0);
      remaining += Number(b.remaining ?? 0);
    }
    return { allocated, used, remaining };
  }, [leaveBalances]);

  const taxYearTotals = useMemo(() => {
    let gross = 0;
    let tax = 0;
    let eobi = 0;
    for (const t of taxHistory) {
      gross += t.grossIncome;
      tax += t.incomeTax;
      eobi += t.eobi;
    }
    return { gross, tax, eobi, total: tax + eobi };
  }, [taxHistory]);

  const statusVariant = (s: string | undefined) => {
    if (s === 'active') return 'success' as const;
    if (s === 'on_leave') return 'warning' as const;
    if (s === 'terminated' || s === 'inactive') return 'danger' as const;
    return 'default' as const;
  };

  if (loadingEmployee) {
    return (
      <Layout userRole="hr">
        <div className="p-8 text-gray-600">Loading employee…</div>
      </Layout>
    );
  }

  if (loadError || !employee) {
    return (
      <Layout userRole="hr">
        <div className="p-8 space-y-4">
          <p className="text-red-600">{loadError || 'Employee not found.'}</p>
          <Button variant="secondary" onClick={() => navigate('/hr/employees')}>
            Back to list
          </Button>
        </div>
      </Layout>
    );
  }

  const ss = employee.salary_structure;
  const grossFromStructure =
    ss == null
      ? 0
      : Number(ss.basic_salary ?? 0) +
        Number(ss.house_allowance ?? 0) +
        Number(ss.transport ?? 0) +
        Number(ss.medical ?? 0) +
        Number(ss.other_allowances ?? 0);

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        {tabLoading && (
          <p className="text-sm text-gray-500">Refreshing attendance, leave, and payroll data…</p>
        )}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex gap-6">
              <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center text-white text-3xl">
                {initials(employee.full_name)}
              </div>
              <div>
                <h1 className="text-gray-900 mb-1">{employee.full_name || '—'}</h1>
                <p className="text-gray-600 mb-2">{employee.designation_name || '—'}</p>
                <Badge variant={statusVariant(employee.status)}>
                  {employee.status ? String(employee.status).replace('_', ' ') : '—'}
                </Badge>
              </div>
            </div>
            <Button variant="secondary" icon={Edit} onClick={() => navigate(`/hr/employees/edit/${id}`)}>
              Edit Profile
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm text-gray-900">{employee.email || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Phone</p>
                <p className="text-sm text-gray-900">{employee.phone || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Branch</p>
                <p className="text-sm text-gray-900">{employee.branch_name || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Joining Date</p>
                <p className="text-sm text-gray-900">{formatDate(employee.joining_date)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200">
          <div className="border-b border-gray-200 px-6">
            <div className="flex gap-6">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 capitalize ${
                    activeTab === tab
                      ? 'border-b-2 border-blue-600 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-gray-900 mb-4">Personal Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Employee ID</p>
                      <p className="text-gray-900">{employee.emp_code || '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Department</p>
                      <p className="text-gray-900">{employee.department_name || '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">CNIC</p>
                      <p className="text-gray-900">{employee.cnic || '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Manager</p>
                      <p className="text-gray-900">—</p>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-200">
                  <h3 className="text-gray-900 mb-4">Salary & Designation Details</h3>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign className="w-5 h-5 text-blue-600" />
                      <p className="text-sm text-blue-900">
                        <strong>Compensation Source:</strong>{' '}
                        {ss
                          ? `Salary structure linked to this employee — ${employee.designation_name || 'designation'}`
                          : 'No salary structure on file for this employee.'}
                      </p>
                    </div>
                    <p className="text-xs text-blue-700 ml-7">
                      Values below are loaded from the HR salary structure record in the database.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Designation</p>
                      <p className="text-gray-900">{employee.designation_name || '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Pay Grade</p>
                      <p className="text-gray-900">—</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Base Salary</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.basic_salary) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">House Allowance</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.house_allowance) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Transport Allowance</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.transport) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Medical Allowance</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.medical) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Other Allowances</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.other_allowances) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Gross (structure)</p>
                      <p className="text-gray-900">{ss ? formatPkr(grossFromStructure) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Provident Fund %</p>
                      <p className="text-gray-900">{ss ? String(ss.provident_fund_pct ?? 0) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">EOBI (monthly)</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.eobi) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Effective Date</p>
                      <p className="text-gray-900">{ss?.effective_from ? formatDate(ss.effective_from) : '—'}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'attendance' && (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-gray-900">Attendance Records</h3>
                    <div className="flex gap-2">
                      <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
                      />
                      <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                        className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
                      >
                        {yearOptions.map((y) => (
                          <option key={y} value={String(y)}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mb-6">
                    <h4 className="text-sm text-gray-700 mb-3">
                      Monthly Attendance — {MONTH_NAMES[ym.m - 1]} {ym.y}
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-gray-600">Date</th>
                            <th className="px-4 py-2 text-left text-gray-600">Status</th>
                            <th className="px-4 py-2 text-left text-gray-600">Check In</th>
                            <th className="px-4 py-2 text-left text-gray-600">Check Out</th>
                            <th className="px-4 py-2 text-left text-gray-600">Hours</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {monthlyRows.map((record) => (
                            <tr key={record.date} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-900">
                                {new Date(record.date + 'T12:00:00').toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </td>
                              <td className="px-4 py-2">
                                {record.status === 'present' && <Badge variant="success">Present</Badge>}
                                {record.status === 'late' && <Badge variant="warning">Late</Badge>}
                                {record.status === 'absent' && <Badge variant="danger">Absent</Badge>}
                                {record.status === 'leave' && <Badge variant="warning">On Leave</Badge>}
                                {record.status === 'weekend' && <Badge variant="default">Weekend</Badge>}
                              </td>
                              <td className="px-4 py-2 text-gray-900">{record.checkIn}</td>
                              <td className="px-4 py-2 text-gray-900">{record.checkOut}</td>
                              <td className="px-4 py-2 text-gray-900">
                                {record.hours > 0 ? `${record.hours.toFixed(2)}h` : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm text-gray-700 mb-3">Yearly Attendance Summary — {yearNum}</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-gray-600">Month</th>
                            <th className="px-4 py-2 text-center text-gray-600">Present</th>
                            <th className="px-4 py-2 text-center text-gray-600">Absent</th>
                            <th className="px-4 py-2 text-center text-gray-600">Leave</th>
                            <th className="px-4 py-2 text-center text-gray-600">Late</th>
                            <th className="px-4 py-2 text-center text-gray-600">Working days</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {yearlyRows.map((record) => (
                            <tr key={record.month} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-900">{record.month}</td>
                              <td className="px-4 py-2 text-center text-green-600">{record.present}</td>
                              <td className="px-4 py-2 text-center text-red-600">{record.absent}</td>
                              <td className="px-4 py-2 text-center text-orange-600">{record.leave}</td>
                              <td className="px-4 py-2 text-center text-yellow-600">{record.late}</td>
                              <td className="px-4 py-2 text-center text-gray-900">{record.totalDays}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'leaves' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-gray-900 mb-4">Leave Balance ({yearNum})</h3>
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-2xl text-blue-600 mb-1">{leaveTotals.allocated}</p>
                      <p className="text-sm text-gray-600">Allocated (all types)</p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="text-2xl text-green-600 mb-1">{leaveTotals.remaining}</p>
                      <p className="text-sm text-gray-600">Remaining</p>
                    </div>
                    <div className="p-4 bg-orange-50 rounded-lg">
                      <p className="text-2xl text-orange-600 mb-1">{leaveTotals.used}</p>
                      <p className="text-sm text-gray-600">Used</p>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <h4 className="text-sm text-blue-900 mb-2">Leave policy</h4>
                    <p className="text-xs text-blue-800">
                      Balances are loaded from the attendance service for this employee and calendar year.
                    </p>
                  </div>

                  <h4 className="text-sm text-gray-700 mb-3">Per leave type</h4>
                  <div className="overflow-x-auto mb-8">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-gray-600">Type</th>
                          <th className="px-4 py-2 text-center text-gray-600">Allocated</th>
                          <th className="px-4 py-2 text-center text-gray-600">Used</th>
                          <th className="px-4 py-2 text-center text-gray-600">Remaining</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {leaveBalances.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-4 text-gray-500 text-center">
                              No leave balances on file for this year.
                            </td>
                          </tr>
                        ) : (
                          leaveBalances.map((b) => (
                            <tr key={String(b.leave_type_name ?? b)} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-900">{b.leave_type_name || '—'}</td>
                              <td className="px-4 py-2 text-center">{Number(b.allocated ?? 0)}</td>
                              <td className="px-4 py-2 text-center">{Number(b.used ?? 0)}</td>
                              <td className="px-4 py-2 text-center">{Number(b.remaining ?? 0)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <h4 className="text-sm text-gray-700 mb-3">Leave history</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-gray-600">Leave Type</th>
                          <th className="px-4 py-2 text-left text-gray-600">Start Date</th>
                          <th className="px-4 py-2 text-left text-gray-600">End Date</th>
                          <th className="px-4 py-2 text-center text-gray-600">Days</th>
                          <th className="px-4 py-2 text-center text-gray-600">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {yearLeaves.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-4 text-gray-500 text-center">
                              No leave requests found for this employee.
                            </td>
                          </tr>
                        ) : (
                          yearLeaves.map((leave) => (
                            <tr key={leave.id} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-900">{leave.leave_type_name || '—'}</td>
                              <td className="px-4 py-2 text-gray-900">
                                {leave.from_date ? new Date(leave.from_date).toLocaleDateString() : '—'}
                              </td>
                              <td className="px-4 py-2 text-gray-900">
                                {leave.to_date ? new Date(leave.to_date).toLocaleDateString() : '—'}
                              </td>
                              <td className="px-4 py-2 text-center text-gray-900">{leave.days ?? '—'}</td>
                              <td className="px-4 py-2 text-center">
                                <Badge
                                  variant={
                                    leave.status === 'approved'
                                      ? 'success'
                                      : leave.status === 'rejected'
                                        ? 'danger'
                                        : 'warning'
                                  }
                                >
                                  {leave.status || '—'}
                                </Badge>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'payroll' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-gray-900 mb-4">Current Salary Structure</h3>
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <p className="text-sm text-gray-500">Basic Salary</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.basic_salary) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Housing Allowance</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.house_allowance) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Transport Allowance</p>
                      <p className="text-gray-900">{ss ? formatPkr(ss.transport) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Gross Salary</p>
                      <p className="text-gray-900">{ss ? formatPkr(grossFromStructure) : '—'}</p>
                    </div>
                  </div>

                  <h4 className="text-sm text-gray-700 mb-3">Payroll history ({yearNum})</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-gray-600">Month</th>
                          <th className="px-4 py-2 text-right text-gray-600">Basic</th>
                          <th className="px-4 py-2 text-right text-gray-600">Allowances</th>
                          <th className="px-4 py-2 text-right text-gray-600">Gross</th>
                          <th className="px-4 py-2 text-right text-gray-600">Deductions</th>
                          <th className="px-4 py-2 text-right text-gray-600">Net Salary</th>
                          <th className="px-4 py-2 text-center text-gray-600">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {payrollHistory.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-4 text-gray-500 text-center">
                              No payroll runs with lines for this employee in {yearNum}.
                            </td>
                          </tr>
                        ) : (
                          payrollHistory.map((payroll) => (
                            <tr key={payroll.key} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-900">{payroll.monthLabel}</td>
                              <td className="px-4 py-2 text-right text-gray-900">
                                PKR {payroll.basicSalary.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-right text-gray-900">
                                PKR {payroll.allowances.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-right text-gray-900">
                                PKR {payroll.grossSalary.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-right text-red-600">
                                PKR {payroll.deductions.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-right text-green-600">
                                PKR {payroll.netSalary.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-center">
                                <Badge variant={payroll.status === 'paid' ? 'success' : 'default'}>{payroll.status}</Badge>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'taxes' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-gray-900 mb-4">Tax Information</h3>
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <p className="text-sm text-gray-500">Tax Year</p>
                      <p className="text-gray-900">{yearNum}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total Gross (runs in year)</p>
                      <p className="text-gray-900">PKR {taxYearTotals.gross.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total Income Tax</p>
                      <p className="text-gray-900">PKR {taxYearTotals.tax.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total EOBI</p>
                      <p className="text-gray-900">PKR {taxYearTotals.eobi.toLocaleString()}</p>
                    </div>
                  </div>

                  <h4 className="text-sm text-gray-700 mb-3">Monthly tax from payroll runs</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-gray-600">Month</th>
                          <th className="px-4 py-2 text-right text-gray-600">Gross Income</th>
                          <th className="px-4 py-2 text-right text-gray-600">Taxable Income (approx.)</th>
                          <th className="px-4 py-2 text-right text-gray-600">Income Tax</th>
                          <th className="px-4 py-2 text-right text-gray-600">EOBI</th>
                          <th className="px-4 py-2 text-right text-gray-600">Total Tax + EOBI</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {taxHistory.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-4 text-gray-500 text-center">
                              No payroll tax lines for this employee in {yearNum}.
                            </td>
                          </tr>
                        ) : (
                          taxHistory.map((tax) => (
                            <tr key={tax.key} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-900">{tax.monthLabel}</td>
                              <td className="px-4 py-2 text-right text-gray-900">
                                PKR {tax.grossIncome.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-right text-gray-900">
                                PKR {tax.taxableIncome.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-right text-orange-600">
                                PKR {tax.incomeTax.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-right text-blue-600">
                                PKR {tax.eobi.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 text-right text-red-600">
                                PKR {tax.totalTax.toLocaleString()}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
