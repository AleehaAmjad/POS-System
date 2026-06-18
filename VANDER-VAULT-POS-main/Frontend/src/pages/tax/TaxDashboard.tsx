import { Layout } from '@/components/layout/Layout';
import { KPICard } from '@/components/common/KPICard';
import { Banknote, FileText, AlertTriangle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useNavigate } from 'react-router';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { useEffect, useMemo, useState } from 'react';
import { taxAPI, unwrapResults } from '@/services/api';

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function TaxDashboard() {
  const navigate = useNavigate();
  const [dash, setDash] = useState({
    tax_collected_this_month: 0,
    tax_due: 0,
    pending_filings: 0,
    ytd_total: 0,
    active_alerts: 0,
    compliance_status: '—',
  });
  const [monthReport, setMonthReport] = useState<{
    income_tax: number;
    eobi: number;
    total_deducted: number;
    annual_trend?: { month: number; year: number; income_tax: number; eobi: number; total: number }[];
  } | null>(null);
  const [alerts, setAlerts] = useState<
    { id: number; title: string; description: string; priority: string; status: string }[]
  >([]);
  const [activities, setActivities] = useState<{ action: string; time: string; user: string }[]>([]);

  useEffect(() => {
    const d = new Date();
    const curMonth = d.getMonth() + 1;
    const curYear = d.getFullYear();
    let cancelled = false;
    (async () => {
      try {
        const [dRes, mRes, aRes, logRes] = await Promise.all([
          taxAPI.dashboardStats(),
          taxAPI.monthlyReport(curMonth, curYear),
          taxAPI.alerts({ page_size: 100 }),
          taxAPI.auditLogs({ page_size: 12 }),
        ]);
        if (cancelled) return;
        setDash({
          tax_collected_this_month: Number(dRes.data.tax_collected_this_month ?? 0),
          tax_due: Number(dRes.data.tax_due ?? 0),
          pending_filings: Number(dRes.data.pending_filings ?? 0),
          ytd_total: Number(dRes.data.ytd_total ?? 0),
          active_alerts: Number(dRes.data.active_alerts ?? 0),
          compliance_status: String(dRes.data.compliance_status ?? '—'),
        });
        setMonthReport(mRes.data);
        const raw = unwrapResults(aRes.data) as {
          id: number;
          title: string;
          message: string;
          severity: string;
          is_resolved: boolean;
        }[];
        setAlerts(
          raw.map((a) => ({
            id: a.id,
            title: a.title,
            description: a.message,
            priority: a.severity === 'high' ? 'high' : a.severity === 'low' ? 'low' : 'medium',
            status: a.is_resolved ? 'resolved' : 'active',
          }))
        );
        const logs = unwrapResults(logRes.data) as {
          action?: string;
          model_name?: string;
          timestamp?: string;
          user_name?: string;
        }[];
        setActivities(
          logs.map((log) => ({
            action: `${log.action || ''} ${log.model_name || ''}`.trim() || 'Activity',
            time: log.timestamp ? new Date(log.timestamp).toLocaleString() : '',
            user: log.user_name || 'User',
          }))
        );
      } catch {
        if (!cancelled) {
          setMonthReport(null);
          setAlerts([]);
          setActivities([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const decemberData = useMemo(() => {
    if (!monthReport) {
      return { payrollTax: 0, salesTax: 0, eobi: 0, totalTax: 0 };
    }
    const it = Number(monthReport.income_tax ?? 0);
    const eo = Number(monthReport.eobi ?? 0);
    const td = Number(monthReport.total_deducted ?? it + eo);
    return {
      payrollTax: it,
      salesTax: Math.max(0, td - it - eo),
      eobi: eo,
      totalTax: td,
    };
  }, [monthReport]);

  const monthlyTax = useMemo(() => {
    const trend = monthReport?.annual_trend;
    if (!trend?.length) return [];
    const last = trend.slice(-6);
    return last.map((t) => ({
      month: MONTH_ABBR[(t.month || 1) - 1] || String(t.month),
      tax: Number(t.total ?? 0),
    }));
  }, [monthReport]);

  const taxDistribution = [
    { name: 'Payroll Tax', value: decemberData.payrollTax, color: '#3B82F6' },
    { name: 'Sales Tax', value: decemberData.salesTax, color: '#10B981' },
    { name: 'EOBI', value: decemberData.eobi, color: '#F59E0B' },
  ];

  const activeAlerts = alerts.filter((a) => a.status === 'active');
  const highPriorityAlerts = activeAlerts.filter((a) => a.priority === 'high');

  const fmtK = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(0)}K` : n.toFixed(0));

  const pieData = taxDistribution.some((d) => d.value > 0)
    ? taxDistribution
    : [{ name: 'No data', value: 1, color: '#E5E7EB' }];

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        <div>
          <h1 className="text-gray-900 mb-1">Tax Dashboard</h1>
          <p className="text-gray-600">Monitor tax collection and compliance status</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPICard
            title="Tax Collected (This Month)"
            value={`PKR ${fmtK(dash.tax_collected_this_month)}`}
            icon={Banknote}
            color="green"
            trend={{ value: 'From filings (accepted)', positive: true }}
          />
          <KPICard
            title="Tax Due"
            value={`PKR ${fmtK(dash.tax_due)}`}
            icon={AlertTriangle}
            color="orange"
            trend={{ value: 'Pending filings total', positive: false }}
          />
          <KPICard title="Filing Status" value={dash.compliance_status} icon={CheckCircle} color="blue" />
          <KPICard
            title="YTD Tax Collection"
            value={`PKR ${(dash.ytd_total / 1000000).toFixed(1)}M`}
            icon={FileText}
            color="purple"
          />
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button variant="primary" onClick={() => navigate('/tax/configuration')} fullWidth>
              Configure Tax
            </Button>
            <Button variant="secondary" onClick={() => navigate('/tax/monthly-report')} fullWidth>
              Generate Report
            </Button>
            <Button variant="secondary" onClick={() => navigate('/tax/fbr-filing')} fullWidth>
              FBR Filing
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-gray-900 mb-4">Tax Distribution (Payroll month view)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-gray-900 mb-4">Tax Collection Trend</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthlyTax.length ? monthlyTax : [{ month: '—', tax: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="tax" fill="#10B981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Upcoming Tax Deadlines</h3>
          <div className="space-y-3">
            {highPriorityAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
              >
                <div className="flex-1">
                  <p className="text-gray-900 mb-1">{alert.title}</p>
                  <p className="text-sm text-gray-500">{alert.description}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded text-sm ${
                    alert.priority === 'high' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {alert.priority.toUpperCase()}
                </span>
              </div>
            ))}
            {highPriorityAlerts.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500" />
                <p>All deadlines are up to date</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Recent Tax Activities</h3>
          <div className="space-y-3">
            {activities.map((activity, index) => (
              <div key={index} className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg">
                <div className="w-2 h-2 bg-green-600 rounded-full mt-2"></div>
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{activity.action}</p>
                  <p className="text-xs text-gray-500">
                    {activity.time} • {activity.user}
                  </p>
                </div>
              </div>
            ))}
            {activities.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-6">No audit activity yet</p>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
