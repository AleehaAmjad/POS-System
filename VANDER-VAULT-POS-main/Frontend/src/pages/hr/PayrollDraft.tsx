import { Layout } from '@/components/layout/Layout';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Calculator, Send, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { payrollAPI } from '@/services/api';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

type DraftRow = {
  id: number;
  employee: string;
  basic: number;
  allowances: number;
  gross: number;
  deductions: number;
  tax: number;
  netPay: number;
  attendance: number;
  overtime: number;
};

function mapPayrollEntry(e: Record<string, unknown>): DraftRow {
  const house = Number(e.house_allowance ?? 0);
  const transport = Number(e.transport ?? 0);
  const medical = Number(e.medical ?? 0);
  const otherA = Number(e.other_allowances ?? 0);
  return {
    id: Number(e.id ?? 0),
    employee: String(e.employee_name ?? ''),
    basic: Number(e.basic_salary ?? 0),
    allowances: house + transport + medical + otherA,
    gross: Number(e.gross_salary ?? 0),
    deductions: Number(e.total_deductions ?? 0),
    tax: Number(e.income_tax ?? 0),
    netPay: Number(e.net_salary ?? 0),
    attendance: Number(e.days_worked ?? 24),
    overtime: 0,
  };
}

export default function PayrollDraft() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [runId, setRunId] = useState<number | null>(null);
  const [payrollData, setPayrollData] = useState<DraftRow[]>([]);
  const [loadHint, setLoadHint] = useState<string | null>(null);
  const [showRecalculateModal, setShowRecalculateModal] = useState(false);
  const [recalculationSummary, setRecalculationSummary] = useState<any>(null);
  const [isRecalculating, setIsRecalculating] = useState(false);

  useEffect(() => {
    let c = false;
    (async () => {
      setLoadHint(null);
      try {
        const { data } = await payrollAPI.draft(month, year);
        if (c) return;
        const run = data as { id?: number; entries?: Record<string, unknown>[] };
        if (run?.id != null) setRunId(Number(run.id));
        else setRunId(null);
        if (Array.isArray(run?.entries)) {
          setPayrollData(run.entries.map(mapPayrollEntry));
        } else {
          setPayrollData([]);
        }
      } catch {
        if (!c) {
          setPayrollData([]);
          setRunId(null);
          setLoadHint(
            `No payroll draft for ${MONTHS[month - 1] || month} ${year}. Create a run via POST payroll/runs/create/ (month & year) or pick another period.`
          );
        }
      }
    })();
    return () => {
      c = true;
    };
  }, [month, year]);

  const calculatePayroll = (employee: any) => {
    const workingDays = 24; // Standard working days in month
    const attendanceRatio = employee.attendance / workingDays;
    
    // Calculate pro-rated basic salary based on attendance
    const adjustedBasic = Math.round(employee.basic * attendanceRatio);
    
    // Calculate overtime pay (1.5x hourly rate)
    const hourlyRate = employee.basic / (workingDays * 8); // 8 hours per day
    const overtimePay = Math.round(employee.overtime * hourlyRate * 1.5);
    
    // Calculate allowances (pro-rated based on attendance)
    const adjustedAllowances = Math.round(employee.allowances * attendanceRatio);
    
    // Gross Salary = Basic + Allowances + Overtime
    const gross = adjustedBasic + adjustedAllowances + overtimePay;
    
    // Calculate deductions (10% Provident Fund + 1500 EOBI)
    const providentFund = Math.round(gross * 0.10);
    const eobi = 1500;
    const deductions = providentFund + eobi;
    
    // Calculate income tax based on slabs
    let tax = 0;
    const annualSalary = gross * 12;
    
    if (annualSalary <= 600000) {
      tax = 0;
    } else if (annualSalary <= 1200000) {
      tax = Math.round(((annualSalary - 600000) * 0.05) / 12);
    } else if (annualSalary <= 2400000) {
      tax = Math.round((30000 + (annualSalary - 1200000) * 0.10) / 12);
    } else if (annualSalary <= 3600000) {
      tax = Math.round((150000 + (annualSalary - 2400000) * 0.15) / 12);
    } else if (annualSalary <= 6000000) {
      tax = Math.round((330000 + (annualSalary - 3600000) * 0.20) / 12);
    } else {
      tax = Math.round((810000 + (annualSalary - 6000000) * 0.25) / 12);
    }
    
    // Net Pay = Gross - Deductions - Tax
    const netPay = gross - deductions - tax;
    
    return {
      ...employee,
      basic: adjustedBasic,
      allowances: adjustedAllowances,
      gross,
      deductions,
      tax,
      netPay,
      overtimePay
    };
  };

  const handleRecalculate = async () => {
    if (runId == null) {
      alert(loadHint || 'No payroll run loaded for this month. Create a payroll run first.');
      return;
    }
    setIsRecalculating(true);
    try {
      const oldTotal = payrollData.reduce((sum, emp) => sum + emp.netPay, 0);
      const oldByEmployee = new Map(payrollData.map((e) => [e.employee, e]));
      const { data } = await payrollAPI.recalculateRun(runId);
      const run = data.run as { entries?: Record<string, unknown>[] };
      const recalculatedData = Array.isArray(run?.entries)
        ? run.entries.map(mapPayrollEntry)
        : [];
      const newTotal = recalculatedData.reduce((sum, emp) => sum + emp.netPay, 0);
      const changes = recalculatedData.map((newEmp) => {
        const oldEmp = oldByEmployee.get(newEmp.employee);
        const reasons: string[] = [];
        if (oldEmp) {
          if (newEmp.attendance !== oldEmp.attendance) {
            reasons.push(`Attendance: ${newEmp.attendance} days`);
          }
          if (newEmp.tax !== oldEmp.tax) {
            reasons.push(`Tax updated: PKR ${newEmp.tax.toLocaleString()}`);
          }
          if (newEmp.basic !== oldEmp.basic || newEmp.allowances !== oldEmp.allowances) {
            reasons.push('Salary structure updated');
          }
        } else {
          reasons.push('New employee added to payroll');
        }
        return {
          employee: newEmp.employee,
          oldNetPay: oldEmp?.netPay ?? 0,
          newNetPay: newEmp.netPay,
          difference: newEmp.netPay - (oldEmp?.netPay ?? 0),
          reason: reasons.length > 0 ? reasons : ['Recalculated from current data'],
        };
      });
      setRecalculationSummary({
        oldTotal,
        newTotal,
        difference: newTotal - oldTotal,
        changes: changes.filter((c) => c.difference !== 0),
        employeesAffected: changes.filter((c) => c.difference !== 0).length,
      });
      setPayrollData(recalculatedData);
      setShowRecalculateModal(true);
    } catch {
      alert('Recalculate failed. The run must be in draft, pending, or approved status.');
    } finally {
      setIsRecalculating(false);
    }
  };

  const handleSubmitForApproval = async () => {
    if (runId == null) {
      alert(loadHint || 'No payroll run loaded for this month. Create a payroll run first.');
      return;
    }
    const confirmed = confirm(
      `Submit Payroll for Approval?\n\n` +
        `Total Employees: ${payrollData.length}\n` +
        `Net Payroll: PKR ${totals.netPay.toLocaleString()}\n\n` +
        `This will submit the draft run to management for approval.`
    );

    if (!confirmed) return;
    try {
      await payrollAPI.submitForApproval(runId);
      alert(
        `Payroll submitted for approval.\n\nRun ID: ${runId}\nDate: ${new Date().toLocaleDateString()}\nTotal net: PKR ${totals.netPay.toLocaleString()}`
      );
    } catch {
      alert('Submit failed. The run must be in draft status and you must be authenticated.');
    }
  };

  const columns = [
    { header: 'Employee', accessor: 'employee' },
    {
      header: 'Basic Salary',
      accessor: 'basic',
      cell: (value: number) => `PKR ${value.toLocaleString()}`
    },
    {
      header: 'Allowances',
      accessor: 'allowances',
      cell: (value: number) => `PKR ${value.toLocaleString()}`
    },
    {
      header: 'Gross Salary',
      accessor: 'gross',
      cell: (value: number) => `PKR ${value.toLocaleString()}`
    },
    {
      header: 'Deductions',
      accessor: 'deductions',
      cell: (value: number) => `PKR ${value.toLocaleString()}`
    },
    {
      header: 'Tax',
      accessor: 'tax',
      cell: (value: number) => `PKR ${value.toLocaleString()}`
    },
    {
      header: 'Net Pay',
      accessor: 'netPay',
      cell: (value: number) => <span className="text-green-600">PKR {value.toLocaleString()}</span>
    }
  ];

  const totals = payrollData.reduce((acc, row) => ({
    gross: acc.gross + row.gross,
    deductions: acc.deductions + row.deductions,
    tax: acc.tax + row.tax,
    netPay: acc.netPay + row.netPay
  }), { gross: 0, deductions: 0, tax: 0, netPay: 0 });

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-gray-900 mb-1">Payroll Draft</h1>
            <p className="text-gray-600">
              {MONTHS[month - 1] || `Month ${month}`} {year} — loaded from payroll draft API
            </p>
            {loadHint && <p className="text-sm text-amber-700 mt-2">{loadHint}</p>}
          </div>
          <div className="flex gap-3 flex-wrap items-center">
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {[0, 1, 2, 3, 4, 5].map((o) => {
                const y = now.getFullYear() - o;
                return (
                  <option key={y} value={y}>
                    {y}
                  </option>
                );
              })}
            </select>
            <Button variant="secondary" icon={Calculator} onClick={handleRecalculate}>Recalculate</Button>
            <Button variant="primary" icon={Send} onClick={handleSubmitForApproval}>Submit for Approval</Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Total Employees</p>
            <p className="text-2xl text-blue-600">{payrollData.length}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Gross Payroll</p>
            <p className="text-2xl text-green-600">PKR {totals.gross.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Total Deductions</p>
            <p className="text-2xl text-orange-600">PKR {totals.deductions.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Net Payroll</p>
            <p className="text-2xl text-purple-600">PKR {totals.netPay.toLocaleString()}</p>
          </div>
        </div>

        {/* Payroll Table */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-gray-900">Salary Breakdown</h3>
          </div>
          <Table columns={columns} data={payrollData} />
          
          {/* Totals Row */}
          <div className="p-4 bg-gray-50 border-t border-gray-200">
            <div className="flex justify-end gap-12 text-sm">
              <div>
                <span className="text-gray-600">Total Gross: </span>
                <span className="text-gray-900">PKR {totals.gross.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-gray-600">Total Deductions: </span>
                <span className="text-gray-900">PKR {totals.deductions.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-gray-600">Total Tax: </span>
                <span className="text-gray-900">PKR {totals.tax.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-gray-600">Total Net Pay: </span>
                <span className="text-green-600">PKR {totals.netPay.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Payroll Notes</h3>
          <textarea
            rows={4}
            placeholder="Add any notes for this payroll period..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Recalculation Summary Modal */}
      {recalculationSummary && (
        <Modal
          isOpen={showRecalculateModal}
          onClose={() => setShowRecalculateModal(false)}
          title="Payroll Recalculation Summary"
        >
          <div className="space-y-6">
            {/* Summary Banner */}
            <div className={`rounded-lg p-4 ${
              recalculationSummary.difference >= 0 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-red-50 border border-red-200'
            }`}>
              <div className="flex items-center gap-3">
                <AlertCircle className={`w-5 h-5 ${
                  recalculationSummary.difference >= 0 ? 'text-green-600' : 'text-red-600'
                }`} />
                <div>
                  <p className="text-sm text-gray-900">
                    Recalculation completed successfully! {recalculationSummary.employeesAffected} employee(s) affected.
                  </p>
                </div>
              </div>
            </div>

            {/* Totals Comparison */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-sm text-gray-600 mb-1">Previous Total</p>
                <p className="text-xl text-gray-900">PKR {recalculationSummary.oldTotal.toLocaleString()}</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-4 text-center">
                <p className="text-sm text-gray-600 mb-1">New Total</p>
                <p className="text-xl text-blue-900">PKR {recalculationSummary.newTotal.toLocaleString()}</p>
              </div>
              <div className={`rounded-lg p-4 text-center ${
                recalculationSummary.difference >= 0 
                  ? 'bg-green-50' 
                  : 'bg-red-50'
              }`}>
                <p className="text-sm text-gray-600 mb-1">Difference</p>
                <p className={`text-xl ${
                  recalculationSummary.difference >= 0 
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}>
                  {recalculationSummary.difference >= 0 ? '+' : ''}PKR {recalculationSummary.difference.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Changes Details */}
            {recalculationSummary.changes.length > 0 ? (
              <div>
                <h4 className="text-gray-900 mb-3">Detailed Changes</h4>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {recalculationSummary.changes.map((change: any, index: number) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-gray-900">{change.employee}</p>
                        <span className={`px-3 py-1 rounded text-sm ${
                          change.difference >= 0 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {change.difference >= 0 ? '+' : ''}PKR {change.difference.toLocaleString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                        <div>
                          <p className="text-gray-600">Previous Net Pay</p>
                          <p className="text-gray-900">PKR {change.oldNetPay.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">New Net Pay</p>
                          <p className="text-gray-900">PKR {change.newNetPay.toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="text-sm">
                        <p className="text-gray-600 mb-1">Reasons:</p>
                        <ul className="list-disc list-inside text-gray-700 space-y-1">
                          {change.reason.map((r: string, i: number) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600">No changes detected. All calculations are up to date.</p>
              </div>
            )}

            {/* Recalculation Details */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-blue-900 mb-2">What was recalculated?</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>✓ Attendance-based salary adjustments (pro-rated for absent days)</li>
                <li>✓ Overtime payments (1.5x hourly rate)</li>
                <li>✓ Tax calculations based on updated income tax slabs</li>
                <li>✓ Provident Fund deductions (10% of gross salary)</li>
                <li>✓ EOBI contributions (PKR 1,500 per employee)</li>
              </ul>
            </div>

            {/* Close Button */}
            <div className="flex justify-end">
              <Button 
                variant="primary" 
                onClick={() => setShowRecalculateModal(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  );
}