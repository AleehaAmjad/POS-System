import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Download, FileText } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { attendanceAPI, hrAPI, payrollAPI, unwrapResults } from '@/services/api';

const reportsData = [
  { id: 'payroll', name: 'Monthly Payroll Report', description: 'Payroll lines for the selected month/year (draft run).', category: 'Payroll' },
  { id: 'attendance', name: 'Attendance Summary', description: 'Attendance logs for the selected month/year.', category: 'Attendance' },
  { id: 'leave', name: 'Leave Balance Report', description: 'Leave balances for the selected calendar year.', category: 'Leaves' },
  { id: 'headcount', name: 'Department-wise Headcount', description: 'Active employees grouped by department.', category: 'General' },
  { id: 'joiners', name: 'New Joiners Report', description: 'Employees whose joining date falls in the selected month/year.', category: 'General' },
  { id: 'taxded', name: 'Employee Tax Deductions', description: 'Income tax and EOBI from the payroll draft for the period.', category: 'Tax' },
];

function escCell(v: unknown): string {
  const s = String(v ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map(escCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}

export default function HRReports() {
  const now = new Date();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(String(now.getMonth() + 1));
  const [selectedYear, setSelectedYear] = useState(String(now.getFullYear()));
  const [employeeCount, setEmployeeCount] = useState(0);
  const [exporting, setExporting] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const { data } = await hrAPI.employees({ page_size: 500 });
        if (!c) setEmployeeCount(unwrapResults(data).length);
      } catch {
        if (!c) setEmployeeCount(0);
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const visibleReports = useMemo(() => {
    if (selectedCategory === 'all') return reportsData;
    return reportsData.filter((r) => r.category.toLowerCase() === selectedCategory);
  }, [selectedCategory]);

  const monthNum = Number(selectedMonth) || now.getMonth() + 1;
  const yearNum = Number(selectedYear) || now.getFullYear();

  const downloadServerReport = async (reportId: string) => {
    const { data } = await hrAPI.generateReport({
      report_type: reportId,
      month: monthNum,
      year: yearNum,
    });
    const recordId = (data as { id?: number }).id;
    if (!recordId) throw new Error('No report id');
    const blobRes = await hrAPI.downloadReport(recordId);
    const blob = blobRes.data as Blob;
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportId}-${yearNum}-${monthNum}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = async (reportId: string) => {
    setMessage(null);
    setExporting(reportId);
    try {
      await downloadServerReport(reportId);
      setMessage('Report saved to database and downloaded.');
      return;
    } catch {
      /* fall back to client-side export */
    }
    try {
      if (reportId === 'payroll' || reportId === 'taxded') {
        const { data } = await payrollAPI.draft(monthNum, yearNum);
        const entries = (data as { entries?: Record<string, unknown>[] }).entries || [];
        if (reportId === 'payroll') {
          const rows: (string | number)[][] = [
            ['emp_code', 'employee', 'department', 'basic', 'gross', 'deductions', 'income_tax', 'eobi', 'net'],
            ...entries.map((e) => [
              String(e.emp_code ?? ''),
              String(e.employee_name ?? ''),
              String(e.department_name ?? ''),
              Number(e.basic_salary ?? 0),
              Number(e.gross_salary ?? 0),
              Number(e.total_deductions ?? 0),
              Number(e.income_tax ?? 0),
              Number(e.eobi ?? 0),
              Number(e.net_salary ?? 0),
            ]),
          ];
          downloadCsv(`payroll-${yearNum}-${monthNum}.csv`, rows);
        } else {
          const rows: (string | number)[][] = [
            ['emp_code', 'employee', 'gross_salary', 'income_tax', 'eobi', 'total_deductions', 'net_salary'],
            ...entries.map((e) => [
              String(e.emp_code ?? ''),
              String(e.employee_name ?? ''),
              Number(e.gross_salary ?? 0),
              Number(e.income_tax ?? 0),
              Number(e.eobi ?? 0),
              Number(e.total_deductions ?? 0),
              Number(e.net_salary ?? 0),
            ]),
          ];
          downloadCsv(`tax-deductions-${yearNum}-${monthNum}.csv`, rows);
        }
        return;
      }

      if (reportId === 'attendance') {
        const { data } = await attendanceAPI.logs({ month: monthNum, year: yearNum, page_size: 800 });
        const logs = unwrapResults(data) as {
          emp_code?: string;
          employee_name?: string;
          date?: string;
          is_present?: boolean;
          check_in?: string | null;
          check_out?: string | null;
        }[];
        const rows: (string | number | boolean)[][] = [
          ['emp_code', 'employee', 'date', 'present', 'check_in', 'check_out'],
          ...logs.map((l) => [
            String(l.emp_code ?? ''),
            String(l.employee_name ?? ''),
            String(l.date ?? ''),
            Boolean(l.is_present),
            String(l.check_in ?? ''),
            String(l.check_out ?? ''),
          ]),
        ];
        downloadCsv(`attendance-${yearNum}-${monthNum}.csv`, rows as (string | number)[][]);
        return;
      }

      if (reportId === 'leave') {
        const { data } = await attendanceAPI.leaveBalances({ year: yearNum, page_size: 800 });
        const bal = unwrapResults(data) as {
          employee_name?: string;
          leave_type_name?: string;
          year?: number;
          allocated?: number;
          used?: number;
          remaining?: number;
        }[];
        const rows: (string | number)[][] = [
          ['employee', 'leave_type', 'year', 'allocated', 'used', 'remaining'],
          ...bal.map((b) => [
            String(b.employee_name ?? ''),
            String(b.leave_type_name ?? ''),
            Number(b.year ?? yearNum),
            Number(b.allocated ?? 0),
            Number(b.used ?? 0),
            Number(b.remaining ?? 0),
          ]),
        ];
        downloadCsv(`leave-balances-${yearNum}.csv`, rows);
        return;
      }

      if (reportId === 'headcount') {
        const { data } = await hrAPI.employees({ page_size: 800 });
        const emps = unwrapResults(data) as { department_name?: string; status?: string }[];
        const active = emps.filter((e) => (e.status || 'active') === 'active');
        const map = new Map<string, number>();
        for (const e of active) {
          const d = e.department_name || 'Unassigned';
          map.set(d, (map.get(d) || 0) + 1);
        }
        const rows: (string | number)[][] = [
          ['department', 'active_employees'],
          ...[...map.entries()].sort((a, b) => a[0].localeCompare(b[0])),
        ];
        downloadCsv(`headcount-${yearNum}-${monthNum}.csv`, rows);
        return;
      }

      if (reportId === 'joiners') {
        const { data } = await hrAPI.employees({ page_size: 800 });
        const emps = unwrapResults(data) as {
          emp_code?: string;
          full_name?: string;
          department_name?: string;
          designation_name?: string;
          joining_date?: string;
          gross_salary?: string | null;
        }[];
        const rows: (string | number)[][] = [
          ['emp_code', 'full_name', 'department', 'designation', 'joining_date', 'gross_salary'],
          ...emps
            .filter((e) => {
              if (!e.joining_date) return false;
              const d = new Date(e.joining_date);
              return d.getFullYear() === yearNum && d.getMonth() + 1 === monthNum;
            })
            .map((e) => [
              String(e.emp_code ?? ''),
              String(e.full_name ?? ''),
              String(e.department_name ?? ''),
              String(e.designation_name ?? ''),
              String(e.joining_date ?? ''),
              Number(e.gross_salary ?? 0),
            ]),
        ];
        downloadCsv(`new-joiners-${yearNum}-${monthNum}.csv`, rows);
        return;
      }
    } catch {
      setMessage('Export failed. Check API access, HR permissions, and that a payroll draft exists for payroll/tax exports.');
    } finally {
      setExporting(null);
    }
  };

  const years = useMemo(() => {
    const y = new Date().getFullYear();
    const start = y + 1;
    const out: number[] = [];
    for (let yy = start; yy >= y - 8; yy -= 1) {
      out.push(yy);
    }
    return out;
  }, []);

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        <div>
          <h1 className="text-gray-900 mb-1">HR Reports</h1>
          <p className="text-gray-600">Generate CSV exports from live HR, attendance, and payroll data</p>
        </div>

        {message && <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{message}</p>}

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Categories</option>
              <option value="payroll">Payroll</option>
              <option value="attendance">Attendance</option>
              <option value="leaves">Leaves</option>
              <option value="tax">Tax</option>
              <option value="general">General</option>
            </select>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={String(i + 1)}>
                  {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleReports.map((report) => (
            <div key={report.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:border-blue-300 transition-colors">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <FileText className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-gray-900 mb-1">{report.name}</h3>
                  <p className="text-sm text-gray-600 mb-2">{report.description}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-500 mb-4">
                    <span className="px-2 py-1 bg-gray-100 rounded">{report.category}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={Download}
                      onClick={() => alert('PDF export is not configured. Use CSV for spreadsheet-ready data.')}
                    >
                      PDF
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Download}
                      disabled={exporting === report.id}
                      onClick={() => handleDownloadExcel(report.id)}
                    >
                      {exporting === report.id ? '…' : 'CSV'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Overview</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl text-blue-600 mb-1">{employeeCount}</p>
              <p>Employees loaded (max 500)</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl text-green-600 mb-1">{visibleReports.length}</p>
              <p>Report types in selected category</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl text-purple-600 mb-1">
                {monthNum}/{yearNum}
              </p>
              <p>Month/year used for payroll, attendance, and joiners exports</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
