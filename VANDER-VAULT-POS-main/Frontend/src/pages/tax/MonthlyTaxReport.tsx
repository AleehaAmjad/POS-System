import { useState, useEffect, useMemo } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Download, FileText, Calendar } from 'lucide-react';
import { taxAPI, payrollAPI, taxV1API, unwrapResults } from '@/services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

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

type PayrollRow = {
  employeeId: string;
  employeeName: string;
  grossSalary: number;
  incomeTax: number;
  eobi: number;
  netSalary: number;
  otherDeductions: number;
};

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export default function MonthlyTaxReport() {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[now.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [monthData, setMonthData] = useState({
    payrollTax: 0,
    salesTax: 0,
    eobi: 0,
    totalTax: 0,
    employeesFromReport: 0,
  });
  const [salesData, setSalesData] = useState<{
    totalSales: number;
    gstCollected: number;
    salesTaxCollected: number;
  } | null>(null);
  const [payrollData, setPayrollData] = useState<PayrollRow[]>([]);

  const monthIndex = MONTHS.indexOf(selectedMonth) + 1;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (monthIndex < 1) return;
      try {
        const [{ data: report }, draftRes, txRes] = await Promise.all([
          taxAPI.monthlyReport(monthIndex, selectedYear),
          payrollAPI.draft(monthIndex, selectedYear).catch(() => ({ data: null })),
          taxV1API.transactions({ page_size: 500 }).catch(() => ({ data: [] })),
        ]);
        if (cancelled) return;
        const incomeTax = num(report?.income_tax);
        const eobi = num(report?.eobi);
        const employeesFromReport = num(report?.employees);

        const txs = unwrapResults(txRes.data) as { created_at?: string; grand_total?: string | number; tax_total?: string | number }[];
        const inMonth = txs.filter((t) => {
          if (!t.created_at) return false;
          const d = new Date(t.created_at);
          return d.getMonth() + 1 === monthIndex && d.getFullYear() === selectedYear;
        });
        const totalSales = inMonth.reduce((s, t) => s + num(t.grand_total), 0);
        const taxFromTx = inMonth.reduce((s, t) => s + num(t.tax_total), 0);

        setMonthData({
          payrollTax: incomeTax,
          salesTax: taxFromTx,
          eobi,
          totalTax: incomeTax + taxFromTx + eobi,
          employeesFromReport,
        });
        setSalesData(
          inMonth.length
            ? {
                totalSales,
                gstCollected: taxFromTx,
                salesTaxCollected: 0,
              }
            : null
        );

        const run = draftRes.data as { entries?: Record<string, unknown>[] } | null;
        const entries = run?.entries;
        if (Array.isArray(entries) && entries.length) {
          setPayrollData(
            entries.map((e) => ({
              employeeId: String(e.emp_code ?? e.employee ?? ''),
              employeeName: String(e.employee_name ?? ''),
              grossSalary: num(e.gross_salary),
              incomeTax: num(e.income_tax),
              eobi: num(e.eobi),
              netSalary: num(e.net_salary),
              otherDeductions: num(e.other_deductions),
            }))
          );
        } else {
          setPayrollData([]);
        }
      } catch {
        if (!cancelled) {
          setMonthData({
            payrollTax: 0,
            salesTax: 0,
            eobi: 0,
            totalTax: 0,
            employeesFromReport: 0,
          });
          setSalesData(null);
          setPayrollData([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [monthIndex, selectedYear, selectedMonth]);

  const taxBreakdown = useMemo(
    () => [
      { name: 'Payroll Tax', value: monthData.payrollTax, color: '#3B82F6' },
      { name: 'Sales Tax', value: monthData.salesTax, color: '#10B981' },
      { name: 'EOBI', value: monthData.eobi, color: '#F59E0B' },
    ],
    [monthData.payrollTax, monthData.salesTax, monthData.eobi]
  );

  const employeeCount = payrollData.length || monthData.employeesFromReport;

  const handleExportPDF = () => {
    alert(`Generating PDF report for ${selectedMonth} ${selectedYear}...`);
  };

  const handleExportExcel = () => {
    const csvContent = [
      ['Monthly Tax Report - ' + selectedMonth + ' ' + selectedYear],
      [''],
      ['Tax Category', 'Amount (PKR)'],
      ['Payroll Tax', monthData.payrollTax],
      ['Sales Tax', monthData.salesTax],
      ['EOBI', monthData.eobi],
      ['Total Tax', monthData.totalTax],
      [''],
      ['Employee Breakdown'],
      ['Employee ID', 'Employee Name', 'Income Tax', 'EOBI', 'Total Deductions'],
      ...payrollData.map((emp) => [
        emp.employeeId,
        emp.employeeName,
        emp.incomeTax,
        emp.eobi,
        emp.incomeTax + emp.eobi + emp.otherDeductions,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monthly-tax-report-${selectedMonth}-${selectedYear}.csv`;
    a.click();
  };

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Monthly Tax Report</h1>
            <p className="text-gray-600">Comprehensive monthly tax report for {selectedYear}</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              icon={FileText}
              onClick={handleExportPDF}
            >
              Export PDF
            </Button>
            <Button
              variant="secondary"
              icon={Download}
              onClick={handleExportExcel}
            >
              Export Excel
            </Button>
          </div>
        </div>

        {/* Month Selector */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <Calendar className="w-5 h-5 text-gray-500" />
            <h3 className="text-gray-900">Select Month</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Month</label>
              <select
                className="w-full md:w-64 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              >
                {MONTHS.map((month) => (
                  <option key={month} value={month}>
                    {month} {selectedYear}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Year</label>
              <select
                className="w-full md:w-64 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
              >
                {[0, 1, 2, 3, 4].map((offset) => {
                  const y = now.getFullYear() - offset;
                  return (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Payroll Tax</p>
                <p className="text-gray-900">PKR {monthData.payrollTax.toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Sales Tax</p>
                <p className="text-gray-900">PKR {monthData.salesTax.toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">EOBI Contribution</p>
                <p className="text-gray-900">PKR {monthData.eobi.toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Tax Collected</p>
                <p className="text-gray-900">PKR {monthData.totalTax.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-gray-900 mb-4">Tax Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={taxBreakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {taxBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `PKR ${value.toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-gray-900 mb-4">Tax Breakdown by Category</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={taxBreakdown}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value: number) => `PKR ${value.toLocaleString()}`} />
                <Bar dataKey="value" fill="#3B82F6">
                  {taxBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Tax Details - {selectedMonth} {selectedYear}</h3>
          <div className="space-y-4">
            <div className="border-b border-gray-200 pb-4">
              <h4 className="text-gray-900 mb-3">Payroll Tax Summary</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Total Employees</p>
                  <p className="text-gray-900">{employeeCount}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Gross Salary</p>
                  <p className="text-gray-900">
                    PKR {payrollData.reduce((sum, r) => sum + r.grossSalary, 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Income Tax Deducted</p>
                  <p className="text-gray-900">PKR {monthData.payrollTax.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="border-b border-gray-200 pb-4">
              <h4 className="text-gray-900 mb-3">Sales Tax Summary</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Total Sales</p>
                  <p className="text-gray-900">
                    PKR {salesData ? salesData.totalSales.toLocaleString() : '0'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">GST Collected</p>
                  <p className="text-gray-900">
                    PKR {salesData ? salesData.gstCollected.toLocaleString() : '0'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Sales Tax Collected</p>
                  <p className="text-gray-900">
                    PKR {salesData ? salesData.salesTaxCollected.toLocaleString() : '0'}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-gray-900 mb-3">EOBI Contribution</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Total EOBI Deducted</p>
                  <p className="text-gray-900">PKR {monthData.eobi.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Employees Covered</p>
                  <p className="text-gray-900">{employeeCount}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Average per Employee</p>
                  <p className="text-gray-900">
                    PKR{' '}
                    {employeeCount > 0
                      ? Math.round(monthData.eobi / employeeCount).toLocaleString()
                      : '0'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Employee-wise Tax Details */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Employee-wise Tax Deductions</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm text-gray-700">Employee ID</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-700">Employee Name</th>
                  <th className="text-right py-3 px-4 text-sm text-gray-700">Gross Salary</th>
                  <th className="text-right py-3 px-4 text-sm text-gray-700">Income Tax</th>
                  <th className="text-right py-3 px-4 text-sm text-gray-700">EOBI</th>
                  <th className="text-right py-3 px-4 text-sm text-gray-700">Net Salary</th>
                </tr>
              </thead>
              <tbody>
                {payrollData.map((record, index) => (
                  <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-900">{record.employeeId}</td>
                    <td className="py-3 px-4 text-sm text-gray-900">{record.employeeName}</td>
                    <td className="py-3 px-4 text-sm text-gray-900 text-right">
                      PKR {record.grossSalary.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 text-right">
                      PKR {record.incomeTax.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 text-right">
                      PKR {record.eobi.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 text-right">
                      PKR {record.netSalary.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
