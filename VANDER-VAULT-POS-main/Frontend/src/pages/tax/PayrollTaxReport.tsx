import { useState, useEffect, useMemo } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Download, FileText, TrendingUp, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from 'recharts';
import { loadPayrollRecordsForYear } from '@/services/payrollAggregates';

const MONTHS_FULL = [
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

export default function PayrollTaxReport() {
  const [viewType, setViewType] = useState<'monthly' | 'employee'>('monthly');
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [records, setRecords] = useState<Awaited<ReturnType<typeof loadPayrollRecordsForYear>>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let c = false;
    (async () => {
      setLoading(true);
      try {
        const r = await loadPayrollRecordsForYear(year);
        if (!c) setRecords(r);
      } catch {
        if (!c) setRecords([]);
      } finally {
        if (!c) setLoading(false);
      }
    })();
    return () => {
      c = true;
    };
  }, [year]);

  const monthlyData = useMemo(() => {
    return MONTHS_FULL.map((month) => {
      const monthRecords = records.filter((r) => r.month === month && r.year === year);
      return {
        month: month.substring(0, 3),
        fullMonth: month,
        totalGross: monthRecords.reduce((sum, r) => sum + r.grossSalary, 0),
        totalTax: monthRecords.reduce((sum, r) => sum + r.incomeTax, 0),
        totalEOBI: monthRecords.reduce((sum, r) => sum + r.eobi, 0),
        totalNet: monthRecords.reduce((sum, r) => sum + r.netSalary, 0),
        employees: monthRecords.length,
      };
    });
  }, [records, year]);

  const employeeData = useMemo(() => {
    const byEmp = new Map<
      string,
      { employeeId: string; name: string; department: string; records: typeof records }
    >();
    for (const r of records) {
      if (r.year !== year) continue;
      if (!byEmp.has(r.employeeId)) {
        byEmp.set(r.employeeId, {
          employeeId: r.employeeId,
          name: r.employeeName,
          department: '—',
          records: [],
        });
      }
      byEmp.get(r.employeeId)!.records.push(r);
    }
    return Array.from(byEmp.values()).map((e) => {
      const empRecords = e.records;
      const totalGross = empRecords.reduce((sum, r) => sum + r.grossSalary, 0);
      const totalTax = empRecords.reduce((sum, r) => sum + r.incomeTax, 0);
      const totalEOBI = empRecords.reduce((sum, r) => sum + r.eobi, 0);
      const totalNet = empRecords.reduce((sum, r) => sum + r.netSalary, 0);
      const avgTaxRate =
        totalGross > 0 ? ((totalTax / totalGross) * 100).toFixed(2) : '0.00';
      return {
        employeeId: e.employeeId,
        name: e.name,
        department: e.department,
        totalGross,
        totalTax,
        totalEOBI,
        totalNet,
        avgTaxRate,
      };
    });
  }, [records, year]);

  const totalAnnualGross = records.filter((r) => r.year === year).reduce((sum, r) => sum + r.grossSalary, 0);
  const totalAnnualTax = records.filter((r) => r.year === year).reduce((sum, r) => sum + r.incomeTax, 0);
  const totalAnnualEOBI = records.filter((r) => r.year === year).reduce((sum, r) => sum + r.eobi, 0);
  const totalAnnualNet = records.filter((r) => r.year === year).reduce((sum, r) => sum + r.netSalary, 0);

  const handleExportReport = () => {
    if (viewType === 'monthly') {
      const csvContent = [
        ['Payroll Tax Report ' + year + ' - Monthly View'],
        [''],
        ['Month', 'Employees', 'Total Gross', 'Income Tax', 'EOBI', 'Total Net'],
        ...monthlyData.map(m => [
          m.fullMonth, m.employees, m.totalGross, m.totalTax, m.totalEOBI, m.totalNet
        ]),
        [''],
        ['Annual Total', '', totalAnnualGross, totalAnnualTax, totalAnnualEOBI, totalAnnualNet]
      ].map(row => row.join(',')).join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payroll-tax-report-monthly-${year}.csv`;
      a.click();
    } else {
      const csvContent = [
        ['Payroll Tax Report ' + year + ' - Employee View'],
        [''],
        ['Employee ID', 'Name', 'Department', 'Total Gross', 'Income Tax', 'EOBI', 'Total Net', 'Avg Tax Rate %'],
        ...employeeData.map(e => [
          e.employeeId, e.name, e.department, e.totalGross, e.totalTax, e.totalEOBI, e.totalNet, e.avgTaxRate
        ]),
        [''],
        ['Total', '', '', totalAnnualGross, totalAnnualTax, totalAnnualEOBI, totalAnnualNet, '']
      ].map(row => row.join(',')).join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payroll-tax-report-employee-${year}.csv`;
      a.click();
    }
  };

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Payroll Tax Report</h1>
            <p className="text-gray-600">
              {loading ? 'Loading…' : `Annual payroll tax analysis for ${year}`}
            </p>
          </div>
          <div className="flex gap-3 items-center">
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            <Button
              variant="secondary"
              icon={Download}
              onClick={handleExportReport}
            >
              Export Report
            </Button>
          </div>
        </div>

        {/* View Toggle */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex gap-3">
            <button
              className={`px-4 py-2 rounded-lg transition-colors ${
                viewType === 'monthly' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              onClick={() => setViewType('monthly')}
            >
              Monthly View
            </button>
            <button
              className={`px-4 py-2 rounded-lg transition-colors ${
                viewType === 'employee' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              onClick={() => setViewType('employee')}
            >
              Employee View
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Gross Payroll</p>
                <p className="text-gray-900">PKR {(totalAnnualGross / 1000000).toFixed(2)}M</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Income Tax</p>
                <p className="text-gray-900">PKR {(totalAnnualTax / 1000000).toFixed(2)}M</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total EOBI</p>
                <p className="text-gray-900">PKR {(totalAnnualEOBI / 1000).toFixed(0)}K</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Net Payroll</p>
                <p className="text-gray-900">PKR {(totalAnnualNet / 1000000).toFixed(2)}M</p>
              </div>
            </div>
          </div>
        </div>

        {viewType === 'monthly' ? (
          <>
            {/* Monthly Chart */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-gray-900 mb-4">Monthly Payroll Tax Trend</h3>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `PKR ${value.toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="totalGross" fill="#3B82F6" name="Gross Salary" />
                  <Bar dataKey="totalTax" fill="#EF4444" name="Income Tax" />
                  <Bar dataKey="totalEOBI" fill="#F59E0B" name="EOBI" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Monthly Data Table */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-gray-900 mb-4">Monthly Breakdown</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm text-gray-700">Month</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Employees</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Gross Salary</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Income Tax</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">EOBI</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Net Salary</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Tax %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyData.map((month, index) => {
                      const taxRate =
                        month.totalGross > 0
                          ? ((month.totalTax / month.totalGross) * 100).toFixed(2)
                          : '0.00';
                      return (
                        <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm text-gray-900">{month.fullMonth}</td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">{month.employees}</td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">
                            PKR {month.totalGross.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-red-600 text-right">
                            PKR {month.totalTax.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-orange-600 text-right">
                            PKR {month.totalEOBI.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-green-600 text-right">
                            PKR {month.totalNet.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 text-right">{taxRate}%</td>
                        </tr>
                      );
                    })}
                    <tr className="bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-900">Total</td>
                      <td className="py-3 px-4 text-sm text-gray-900 text-right">-</td>
                      <td className="py-3 px-4 text-sm text-gray-900 text-right">
                        PKR {totalAnnualGross.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-red-600 text-right">
                        PKR {totalAnnualTax.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-orange-600 text-right">
                        PKR {totalAnnualEOBI.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-green-600 text-right">
                        PKR {totalAnnualNet.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 text-right">
                        {totalAnnualGross > 0
                          ? ((totalAnnualTax / totalAnnualGross) * 100).toFixed(2)
                          : '0.00'}
                        %
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Employee Chart */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-gray-900 mb-4">Employee Tax Comparison</h3>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={employeeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="employeeId" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `PKR ${value.toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="totalGross" fill="#3B82F6" name="Gross Salary" />
                  <Bar dataKey="totalTax" fill="#EF4444" name="Income Tax" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Employee Data Table */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-gray-900 mb-4">Employee-wise Annual Summary</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm text-gray-700">Employee ID</th>
                      <th className="text-left py-3 px-4 text-sm text-gray-700">Name</th>
                      <th className="text-left py-3 px-4 text-sm text-gray-700">Department</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Annual Gross</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Income Tax</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">EOBI</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Annual Net</th>
                      <th className="text-right py-3 px-4 text-sm text-gray-700">Avg Tax %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employeeData.map((emp, index) => (
                      <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm text-gray-900">{emp.employeeId}</td>
                        <td className="py-3 px-4 text-sm text-gray-900">{emp.name}</td>
                        <td className="py-3 px-4 text-sm text-gray-900">{emp.department}</td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">
                          PKR {emp.totalGross.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-red-600 text-right">
                          PKR {emp.totalTax.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-orange-600 text-right">
                          PKR {emp.totalEOBI.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-green-600 text-right">
                          PKR {emp.totalNet.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 text-right">{emp.avgTaxRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
