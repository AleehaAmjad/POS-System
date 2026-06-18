import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Download, Printer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { hrAPI, payrollAPI, unwrapResults } from '@/services/api';

type PayslipRow = {
  id: number;
  employee: number;
  employee_name: string;
  period_start: string;
  period_end: string;
  gross_amount: number;
  net_amount: number;
  deduction_amount: number;
  payslip?: Record<string, unknown>;
};

type EmployeeOption = {
  id: number;
  full_name: string;
  emp_code?: string;
};

function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}

export default function PayslipViewer() {
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [payslips, setPayslips] = useState<PayslipRow[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedLineId, setSelectedLineId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, slipRes] = await Promise.all([
        hrAPI.employees({ page_size: 500 }),
        payrollAPI.payslips(),
      ]);
      const emps = unwrapResults(empRes.data) as EmployeeOption[];
      const slips = (slipRes.data?.results ?? unwrapResults(slipRes.data)) as PayslipRow[];
      setEmployees(emps);
      setPayslips(slips);
      if (emps.length) {
        setSelectedEmployee((prev) => prev || String(emps[0].id));
      }
    } catch {
      setEmployees([]);
      setPayslips([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const employeeSlips = useMemo(() => {
    const empId = Number(selectedEmployee);
    return payslips
      .filter((s) => s.employee === empId)
      .sort((a, b) => b.period_start.localeCompare(a.period_start));
  }, [payslips, selectedEmployee]);

  useEffect(() => {
    setSelectedLineId(employeeSlips[0]?.id ?? null);
  }, [employeeSlips]);

  const selectedSlip = employeeSlips.find((s) => s.id === selectedLineId) ?? employeeSlips[0];
  const payload = (selectedSlip?.payslip ?? {}) as {
    components?: Record<string, number>;
    totals?: Record<string, number>;
    employee?: { name?: string };
  };
  const components = payload.components ?? {};
  const totals = payload.totals ?? {};

  const handleDownload = async () => {
    if (!selectedSlip) {
      alert('No payslip available for this employee. Run payroll for the period first.');
      return;
    }
    setDownloading(true);
    try {
      const { data } = await payrollAPI.downloadPayslip(selectedSlip.id);
      const filename = `payslip-${selectedSlip.employee_name.replace(/\s+/g, '-')}-${selectedSlip.period_start.slice(0, 7)}.csv`;
      downloadBlob(data as Blob, filename);
    } catch {
      alert('Download failed. Ensure payroll has been calculated for this period.');
    } finally {
      setDownloading(false);
    }
  };

  const periodLabel = selectedSlip
    ? `${selectedSlip.period_start} – ${selectedSlip.period_end}`
    : 'No payslip on file';

  return (
    <Layout userRole="hr">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Payslip Viewer</h1>
            <p className="text-gray-600">View and download payslips from payroll runs</p>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print
            </Button>
            <Button variant="primary" icon={Download} onClick={handleDownload} disabled={downloading || !selectedSlip}>
              {downloading ? 'Downloading…' : 'Download CSV'}
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Select Employee</label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={String(emp.id)}>
                    {emp.full_name} {emp.emp_code ? `(${emp.emp_code})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Select Period</label>
              <select
                value={selectedLineId ?? ''}
                onChange={(e) => setSelectedLineId(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={!employeeSlips.length}
              >
                {employeeSlips.map((slip) => (
                  <option key={slip.id} value={slip.id}>
                    {slip.period_start} – {slip.period_end}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <p className="text-gray-500">Loading payslips…</p>
        ) : !selectedSlip ? (
          <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-4">
            No payslips found for this employee. Create and approve a payroll run for the month first.
          </p>
        ) : (
          <div className="bg-white rounded-lg border-2 border-gray-300 p-8 print:border-0">
            <div className="text-center mb-8 pb-6 border-b-2 border-gray-300">
              <h2 className="text-2xl mb-2">Payslip</h2>
              <p className="text-gray-600">{periodLabel}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8 text-sm">
              <div>
                <p className="text-gray-500">Employee</p>
                <p className="font-medium">{payload.employee?.name || selectedSlip.employee_name}</p>
              </div>
              <div>
                <p className="text-gray-500">Gross Pay</p>
                <p className="font-medium">PKR {Number(totals.gross ?? selectedSlip.gross_amount).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-gray-500">Deductions</p>
                <p className="font-medium">
                  PKR {Number(totals.deductions ?? selectedSlip.deduction_amount).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Net Pay</p>
                <p className="font-medium text-green-700">
                  PKR {Number(totals.net ?? selectedSlip.net_amount).toLocaleString()}
                </p>
              </div>
            </div>

            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Component</th>
                  <th className="text-right py-2">Amount (PKR)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2">Present days</td>
                  <td className="text-right">{components.presentDays ?? '—'}</td>
                </tr>
                <tr>
                  <td className="py-2">Regular pay</td>
                  <td className="text-right">{Number(components.regularPay ?? 0).toLocaleString()}</td>
                </tr>
                <tr>
                  <td className="py-2">Overtime pay</td>
                  <td className="text-right">{Number(components.overtimePay ?? 0).toLocaleString()}</td>
                </tr>
                <tr>
                  <td className="py-2">Allowances</td>
                  <td className="text-right">{Number(components.allowances ?? 0).toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}