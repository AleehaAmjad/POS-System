import { Layout } from '@/components/layout/Layout';
import { KPICard } from '@/components/common/KPICard';
import { Users, Calendar, Banknote, UserCheck } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useNavigate } from 'react-router';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useEffect, useState } from 'react';
import { hrAPI, unwrapResults, attendanceAPI } from '@/services/api';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444'];

export default function HRDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    onLeave: 0,
    departments: 0,
    newThisMonth: 0,
  });
  const [departmentData, setDepartmentData] = useState<{ name: string; value: number; color: string }[]>([]);
  const [recentActivities, setRecentActivities] = useState<
    { employee: string; action: string; time: string; status: string }[]
  >([]);
  const [pendingLeaves, setPendingLeaves] = useState(0);
  const [pendingCorrections, setPendingCorrections] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dashRes, empRes, logRes, leaveRes, correctionRes] = await Promise.all([
          hrAPI.dashboardStats(),
          hrAPI.employees({ page_size: 500 }),
          hrAPI.auditLogs({ page_size: 15 }),
          attendanceAPI.leaveRequests({ status: 'pending', page_size: 200 }),
          attendanceAPI.correctionRequests({ status: 'pending', page_size: 200 }),
        ]);
        if (cancelled) return;
        const d = dashRes.data;
        setStats({
          totalEmployees: d.total_employees ?? 0,
          activeEmployees: d.active_employees ?? 0,
          onLeave: d.on_leave_today ?? 0,
          departments: d.departments ?? 0,
          newThisMonth: d.new_this_month ?? 0,
        });
        const emps = unwrapResults(empRes.data);
        const byDept: Record<string, number> = {};
        emps.forEach((e: { department_name?: string }) => {
          const n = e.department_name || 'Unassigned';
          byDept[n] = (byDept[n] || 0) + 1;
        });
        setDepartmentData(
          Object.entries(byDept).map(([name, value], i) => ({
            name,
            value,
            color: COLORS[i % COLORS.length],
          }))
        );
        const logs = unwrapResults(logRes.data);
        setRecentActivities(
          logs.slice(0, 8).map(
            (log: {
              user_name?: string;
              action?: string;
              model_name?: string;
              timestamp?: string;
            }) => ({
              employee: log.user_name || 'System',
              action: `${log.action || ''} ${log.model_name || ''}`.trim(),
              time: log.timestamp ? new Date(log.timestamp).toLocaleString() : '',
              status: 'completed',
            })
          )
        );
        setPendingLeaves(unwrapResults(leaveRes.data).length);
        setPendingCorrections(unwrapResults(correctionRes.data).length);
      } catch {
        if (!cancelled) {
          setDepartmentData([]);
          setRecentActivities([]);
          setPendingLeaves(0);
          setPendingCorrections(0);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        <div>
          <h1 className="text-gray-900 mb-1">HR Dashboard</h1>
          <p className="text-gray-600">Manage your workforce and HR operations</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPICard
            title="Total Employees"
            value={String(stats.totalEmployees)}
            icon={Users}
            color="blue"
            trend={{ value: `${stats.newThisMonth} new this month`, positive: true }}
          />
          <KPICard
            title="Present Today"
            value={String(Math.max(0, stats.activeEmployees - stats.onLeave))}
            icon={UserCheck}
            color="green"
            trend={{
              value:
                stats.totalEmployees > 0
                  ? `${Math.round(((stats.activeEmployees - stats.onLeave) / stats.totalEmployees) * 100)}% estimate`
                  : '0% attendance',
              positive: true,
            }}
          />
          <KPICard
            title="On Leave"
            value={String(stats.onLeave)}
            icon={Calendar}
            color="orange"
          />
          <KPICard
            title="Payroll Status"
            value="View runs"
            icon={Banknote}
            color="purple"
          />
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              variant="primary"
              onClick={() => navigate('/hr/employees/add')}
              fullWidth
            >
              Add Employee
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate('/hr/payroll/draft')}
              fullWidth
            >
              View Payroll
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate('/hr/attendance')}
              fullWidth
            >
              Attendance Logs
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Department Distribution */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-gray-900 mb-4">Employees by Department</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={departmentData.length ? departmentData : [{ name: 'No data', value: 1, color: '#E5E7EB' }]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {(departmentData.length ? departmentData : [{ name: 'No data', value: 1, color: '#E5E7EB' }]).map(
                    (entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    )
                  )}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Recent Activities */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-gray-900 mb-4">Recent Activities</h3>
            <div className="space-y-3">
              {recentActivities.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-900">{activity.employee}</p>
                    <p className="text-xs text-gray-500">
                      {activity.action} • {activity.time}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      activity.status === 'on-time'
                        ? 'bg-green-100 text-green-700'
                        : activity.status === 'late'
                          ? 'bg-red-100 text-red-700'
                          : activity.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {activity.status}
                  </span>
                </div>
              ))}
              {recentActivities.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-6">No recent audit activity</p>
              )}
            </div>
          </div>
        </div>

        {/* Pending Actions */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Pending Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 cursor-pointer transition-colors">
              <p className="text-2xl text-blue-600 mb-1">{pendingLeaves}</p>
              <p className="text-sm text-gray-600">Leave Requests</p>
            </div>
            <div
              className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 cursor-pointer transition-colors"
              onClick={() => navigate('/hr/attendance')}
              role="button"
              tabIndex={0}
            >
              <p className="text-2xl text-orange-600 mb-1">{pendingCorrections}</p>
              <p className="text-sm text-gray-600">Attendance Corrections</p>
            </div>
            <div className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 cursor-pointer transition-colors">
              <p className="text-2xl text-green-600 mb-1">-</p>
              <p className="text-sm text-gray-600">Payroll Approval</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
