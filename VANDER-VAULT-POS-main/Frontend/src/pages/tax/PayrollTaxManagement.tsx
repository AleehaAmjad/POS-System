import { useState, useEffect, useMemo } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Download, Filter } from 'lucide-react';
import { loadPayrollRecordsForYear, type PayrollFlatRecord } from '@/services/payrollAggregates';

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

export default function PayrollTaxManagement() {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[now.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedEmployee, setSelectedEmployee] = useState('all');
  const [records, setRecords] = useState<PayrollFlatRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let c = false;
    (async () => {
      setLoading(true);
      try {
        const flat = await loadPayrollRecordsForYear(selectedYear);
        if (!c) setRecords(flat);
      } catch {
        if (!c) setRecords([]);
      } finally {
        if (!c) setLoading(false);
      }
    })();
    return () => {
      c = true;
    };
  }, [selectedYear]);

  const employeeOptions = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of records) {
      if (r.year !== selectedYear) continue;
      if (r.employeeId) m.set(r.employeeId, r.employeeName || r.employeeId);
    }
    return Array.from(m.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [records, selectedYear]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const monthMatch = record.month === selectedMonth && record.year === selectedYear;
      const employeeMatch =
        selectedEmployee === 'all' || record.employeeId === selectedEmployee;
      return monthMatch && employeeMatch;
    });
  }, [records, selectedMonth, selectedYear, selectedEmployee]);

  const totalTax = filteredRecords.reduce((sum, record) => sum + record.incomeTax, 0);
  const totalEOBI = filteredRecords.reduce((sum, record) => sum + record.eobi, 0);
  const totalDeductions = filteredRecords.reduce(
    (sum, record) => sum + record.incomeTax + record.eobi + record.otherDeductions,
    0
  );

  const handleExport = () => {
    const csvContent = [
      [
        'Employee ID',
        'Employee Name',
        'Month',
        'Year',
        'Basic Salary',
        'Allowances',
        'Gross Salary',
        'Income Tax',
        'EOBI',
        'Other Deductions',
        'Net Salary',
        'Status',
      ].join(','),
      ...filteredRecords.map((record) =>
        [
          record.employeeId,
          record.employeeName,
          record.month,
          record.year,
          record.basicSalary,
          record.allowances,
          record.grossSalary,
          record.incomeTax,
          record.eobi,
          record.otherDeductions,
          record.netSalary,
          record.status,
        ].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll-tax-${selectedMonth}-${selectedYear}.csv`;
    a.click();
  };

  const columns = [
    { header: 'Employee ID', accessor: 'employeeId' },
    { header: 'Employee Name', accessor: 'employeeName' },
    {
      header: 'Gross Salary',
      accessor: 'grossSalary',
      cell: (value: number) => `PKR ${Number(value).toLocaleString()}`,
    },
    {
      header: 'Income Tax',
      accessor: 'incomeTax',
      cell: (value: number) => `PKR ${Number(value).toLocaleString()}`,
    },
    {
      header: 'EOBI',
      accessor: 'eobi',
      cell: (value: number) => `PKR ${Number(value).toLocaleString()}`,
    },
    {
      header: 'Other Deductions',
      accessor: 'otherDeductions',
      cell: (value: number) => `PKR ${Number(value).toLocaleString()}`,
    },
    {
      header: 'Net Salary',
      accessor: 'netSalary',
      cell: (value: number) => `PKR ${Number(value).toLocaleString()}`,
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (value: string) => (
        <Badge
          variant={
            value === 'paid' ? 'success' : value === 'approved' || value === 'pending_approval' ? 'info' : 'default'
          }
        >
          {String(value).toUpperCase()}
        </Badge>
      ),
    },
  ];

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Payroll Tax Management</h1>
            <p className="text-gray-600">
              {loading
                ? 'Loading payroll data…'
                : 'Manage and review payroll tax deductions from posted payroll runs.'}
            </p>
          </div>
          <Button variant="secondary" icon={Download} onClick={handleExport}>
            Export Report
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-1">Total Income Tax</p>
            <p className="text-gray-900">PKR {totalTax.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-1">Total EOBI</p>
            <p className="text-gray-900">PKR {totalEOBI.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-1">Total Deductions</p>
            <p className="text-gray-900">PKR {totalDeductions.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-4 mb-4">
            <Filter className="w-5 h-5 text-gray-500" />
            <h3 className="text-gray-900">Filters</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Year</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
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
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Select Month</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              <label className="block text-sm text-gray-700 mb-2">Select Employee</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
              >
                <option value="all">All Employees</option>
                {employeeOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name} ({id})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">
            Payroll Tax Records - {selectedMonth} {selectedYear}
          </h3>
          <Table columns={columns} data={filteredRecords} />
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Tax Breakdown by Employee</h3>
          <div className="space-y-3">
            {filteredRecords.map((record, index) => {
              const totalTaxForEmployee = record.incomeTax + record.eobi + record.otherDeductions;
              const taxPercentage =
                record.grossSalary > 0
                  ? ((totalTaxForEmployee / record.grossSalary) * 100).toFixed(2)
                  : '0.00';

              return (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                >
                  <div className="flex-1">
                    <p className="text-gray-900">{record.employeeName}</p>
                    <p className="text-sm text-gray-500">
                      Tax: PKR {totalTaxForEmployee.toLocaleString()} ({taxPercentage}% of gross)
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">
                      Gross: PKR {record.grossSalary.toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600">Net: PKR {record.netSalary.toLocaleString()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}
