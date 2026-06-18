import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Download, CheckCircle, AlertCircle, Clock, Filter } from 'lucide-react';
import { taxAPI, unwrapResults } from '@/services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

type CompRow = {
  id: number;
  date: string;
  complianceType: string;
  description: string;
  status: 'compliant' | 'non-compliant' | 'under-review';
  filingReference?: string;
};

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

function filingToRow(f: {
  id: number;
  period_month: number;
  period_year: number;
  filing_type: string;
  status: string;
  reference_no?: string;
  created_at?: string;
}): CompRow {
  let status: CompRow['status'] = 'under-review';
  if (f.status === 'accepted') status = 'compliant';
  else if (f.status === 'pending' || f.status === 'submitted') status = 'under-review';
  else status = 'non-compliant';
  return {
    id: f.id,
    date: (f.created_at || `${f.period_year}-${String(f.period_month).padStart(2, '0')}-01`).slice(0, 10),
    complianceType: f.filing_type,
    description: `${MONTHS[(f.period_month || 1) - 1] || f.period_month} ${f.period_year} — ${f.filing_type}`,
    status,
    filingReference: f.reference_no,
  };
}

export default function ComplianceHistory() {
  const [records, setRecords] = useState<CompRow[]>([]);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [filterStatus, setFilterStatus] = useState<'all' | 'compliant' | 'non-compliant' | 'under-review'>('all');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const { data } = await taxAPI.complianceHistory(year);
        if (c) return;
        const raw = Array.isArray(data) ? data : unwrapResults(data);
        setRecords((raw as Parameters<typeof filingToRow>[0][]).map(filingToRow));
      } catch {
        if (!c) setRecords([]);
      }
    })();
    return () => {
      c = true;
    };
  }, [year]);

  const types = Array.from(new Set(records.map(r => r.complianceType)));

  const filteredRecords = records.filter(record => {
    const statusMatch = filterStatus === 'all' || record.status === filterStatus;
    const typeMatch = filterType === 'all' || record.complianceType === filterType;
    return statusMatch && typeMatch;
  });

  const compliantCount = records.filter(r => r.status === 'compliant').length;
  const nonCompliantCount = records.filter(r => r.status === 'non-compliant').length;
  const underReviewCount = records.filter(r => r.status === 'under-review').length;
  const complianceRate = records.length ? ((compliantCount / records.length) * 100).toFixed(1) : '0.0';

  const statusDistribution = [
    { name: 'Compliant', value: compliantCount, color: '#10B981' },
    { name: 'Non-Compliant', value: nonCompliantCount, color: '#EF4444' },
    { name: 'Under Review', value: underReviewCount, color: '#F59E0B' }
  ].filter(item => item.value > 0);

  // Group by month for trend
  const monthlyCompliance = records.reduce((acc: any, record) => {
    const month = record.date.substring(0, 7); // YYYY-MM
    if (!acc[month]) {
      acc[month] = { month, compliant: 0, total: 0 };
    }
    acc[month].total++;
    if (record.status === 'compliant') {
      acc[month].compliant++;
    }
    return acc;
  }, {});

  const trendData = Object.values(monthlyCompliance).map((item: any) => ({
    month: item.month.substring(5), // Just MM
    rate: ((item.compliant / item.total) * 100).toFixed(1)
  }));

  const handleExport = () => {
    const csvContent = [
      ['Date', 'Compliance Type', 'Description', 'Status', 'Filing Reference'].join(','),
      ...filteredRecords.map(record => 
        [record.date, record.complianceType, record.description, record.status, record.filingReference || '-'].join(',')
      )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compliance-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const columns = [
    { header: 'ID', accessor: 'id' },
    { header: 'Date', accessor: 'date' },
    { header: 'Compliance Type', accessor: 'complianceType' },
    { 
      header: 'Description', 
      accessor: 'description',
      cell: (value: string) => (
        <span className="text-sm text-gray-700">{value}</span>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (value: string) => (
        <Badge variant={
          value === 'compliant' ? 'success' : 
          value === 'non-compliant' ? 'danger' : 
          'warning'
        }>
          {value.toUpperCase().replace('-', ' ')}
        </Badge>
      )
    },
    { 
      header: 'Reference', 
      accessor: 'filingReference',
      cell: (value: string) => value || '-'
    }
  ];

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Compliance History</h1>
            <p className="text-gray-600">Track tax compliance records and filing history</p>
          </div>
          <Button
            variant="secondary"
            icon={Download}
            onClick={handleExport}
          >
            Export History
          </Button>
        </div>

        {/* Summary Banner */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl mb-1">{complianceRate}%</h2>
                <p className="text-sm opacity-90">Overall Compliance Rate</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-90">Total Records</p>
              <p className="text-2xl">{records.length}</p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Compliant</p>
                <p className="text-gray-900">{compliantCount} filings</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Non-Compliant</p>
                <p className="text-gray-900">{nonCompliantCount} filings</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Under Review</p>
                <p className="text-gray-900">{underReviewCount} filings</p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-gray-900 mb-4">Compliance Status Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-gray-900 mb-4">Monthly Compliance Rate Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value: number) => `${value}%`} />
                <Bar dataKey="rate" fill="#10B981" name="Compliance Rate %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-4 mb-4">
            <Filter className="w-5 h-5 text-gray-500" />
            <h3 className="text-gray-900">Filters</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Tax year (API)</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {[2027, 2026, 2025, 2024, 2023].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Filter by Status</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
              >
                <option value="all">All Status</option>
                <option value="compliant">Compliant</option>
                <option value="non-compliant">Non-Compliant</option>
                <option value="under-review">Under Review</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Filter by Type</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="all">All Types</option>
                {types.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Compliance Records Table */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Compliance Records</h3>
          <Table 
            columns={columns} 
            data={filteredRecords}
          />
        </div>

        {/* Compliance by Type */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Compliance Summary by Type</h3>
          <div className="space-y-3">
            {types.map((type, index) => {
              const typeRecords = records.filter(r => r.complianceType === type);
              const typeCompliant = typeRecords.filter(r => r.status === 'compliant').length;
              const typeRate = typeRecords.length
                ? ((typeCompliant / typeRecords.length) * 100).toFixed(1)
                : '0.0';
              
              return (
                <div key={index} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-green-300 transition-colors">
                  <div className="flex-1">
                    <p className="text-gray-900">{type}</p>
                    <p className="text-sm text-gray-500">
                      {typeCompliant} of {typeRecords.length} compliant ({typeRate}%)
                    </p>
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full transition-all"
                        style={{ width: `${typeRate}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="ml-4">
                    <Badge variant={
                      parseFloat(typeRate) === 100 ? 'success' :
                      parseFloat(typeRate) >= 80 ? 'info' :
                      parseFloat(typeRate) >= 60 ? 'warning' :
                      'danger'
                    }>
                      {typeRate}%
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Compliance Activities */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Recent Compliance Activities</h3>
          <div className="space-y-3">
            {filteredRecords.slice(0, 8).map((record, index) => (
              <div key={index} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    record.status === 'compliant' ? 'bg-green-600' :
                    record.status === 'non-compliant' ? 'bg-red-600' :
                    'bg-yellow-600'
                  }`}></div>
                  <div>
                    <p className="text-sm text-gray-900">{record.description}</p>
                    <p className="text-xs text-gray-500">
                      {record.date} • {record.complianceType}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {record.filingReference && (
                    <span className="text-xs text-gray-500">{record.filingReference}</span>
                  )}
                  <Badge variant={
                    record.status === 'compliant' ? 'success' : 
                    record.status === 'non-compliant' ? 'danger' : 
                    'warning'
                  }>
                    {record.status.toUpperCase().replace('-', ' ')}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
