import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Table } from '@/components/common/Table';
import { Plus, Search, Filter, Eye, Edit, UserX } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useEffect, useMemo, useState } from 'react';
import { hrAPI, unwrapResults } from '@/services/api';

type Row = {
  id: number;
  name: string;
  role: string;
  department: string;
  status: string;
  salary: number;
};

function formatApiErrors(data: unknown): string {
  if (data == null) return 'Request failed.';
  if (typeof data === 'string') return data;
  if (typeof data === 'object' && data !== null && 'detail' in data) {
    const d = (data as { detail: unknown }).detail;
    if (typeof d === 'string') return d;
  }
  if (Array.isArray(data)) return data.map(String).join('\n');
  if (typeof data === 'object') {
    return Object.entries(data as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
      .join('\n');
  }
  return 'Request failed.';
}

export default function EmployeeList() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [rows, setRows] = useState<Row[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadEmployees = async (cancelled?: { current: boolean }) => {
    try {
      const { data } = await hrAPI.employees({ page_size: 500 });
      if (cancelled?.current) return;
      const list = unwrapResults(data) as {
        id: number;
        full_name: string;
        designation_name?: string;
        department_name?: string;
        status?: string;
        gross_salary?: string | null;
      }[];
      setRows(
        list.map((e) => ({
          id: e.id,
          name: e.full_name,
          role: e.designation_name || '',
          department: e.department_name || '',
          status: (e.status || 'active').replace('_', '-'),
          salary: e.gross_salary != null ? Math.round(Number(e.gross_salary)) : 0,
        }))
      );
    } catch {
      if (!cancelled?.current) setRows([]);
    }
  };

  useEffect(() => {
    const cancelled = { current: false };
    loadEmployees(cancelled);
    return () => {
      cancelled.current = true;
    };
  }, []);

  const handleDelete = async (row: Row, e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      !window.confirm(
        `Delete ${row.name}? This cannot be undone. Employees with payroll history must be marked inactive instead.`
      )
    ) {
      return;
    }
    setDeletingId(row.id);
    try {
      await hrAPI.deleteEmployee(row.id);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err: unknown) {
      const ax = err as { response?: { data?: unknown } };
      alert(formatApiErrors(ax.response?.data));
    } finally {
      setDeletingId(null);
    }
  };

  const departmentOptions = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      if (r.department) set.add(r.department);
    });
    return Array.from(set).sort();
  }, [rows]);

  const filteredEmployees = rows.filter((emp) => {
    const matchesSearch =
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.role.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = filterDepartment === 'all' || emp.department === filterDepartment;
    return matchesSearch && matchesDepartment;
  });

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Role', accessor: 'role' },
    { header: 'Department', accessor: 'department' },
    {
      header: 'Status',
      accessor: 'status',
      cell: (value: string) => (
        <Badge variant={value === 'active' ? 'success' : 'warning'}>{value}</Badge>
      ),
    },
    {
      header: 'Salary',
      accessor: 'salary',
      cell: (value: number) => `PKR ${value.toLocaleString()}`,
    },
    {
      header: 'Actions',
      accessor: 'actions',
      cell: (_: unknown, row: Row) => (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate(`/hr/employees/${row.id}`)}
            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/hr/employees/edit/${row.id}`)}
            className="p-1 text-gray-600 hover:bg-gray-50 rounded"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete employee"
            disabled={deletingId === row.id}
            onClick={(e) => handleDelete(row, e)}
            className="p-1 text-red-600 hover:bg-red-50 rounded disabled:opacity-50"
          >
            <UserX className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Employee List</h1>
            <p className="text-gray-600">{filteredEmployees.length} employees found</p>
          </div>
          <Button variant="primary" icon={Plus} onClick={() => navigate('/hr/employees/add')}>
            Add Employee
          </Button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Departments</option>
              {departmentOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <Button variant="secondary" icon={Filter}>
              More Filters
            </Button>
          </div>
        </div>

        {/* Employee Table */}
        <div className="bg-white rounded-lg border border-gray-200">
          <Table
            columns={columns}
            data={filteredEmployees}
            onRowClick={(row) => navigate(`/hr/employees/${row.id}`)}
          />
        </div>
      </div>
    </Layout>
  );
}
