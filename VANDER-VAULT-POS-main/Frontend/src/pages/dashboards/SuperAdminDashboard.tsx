import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Banknote, TrendingUp, Server, Building2, Activity, ArrowUp } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { fetchDashboardSummary, type DashboardSummary } from '@/services/dashboardService';

const defaultKpis = {
  totalRevenue: 0,
  totalProfit: 0,
  totalUsers: 0,
  systemHealth: 0,
  activeBranches: 1,
  totalTransactions: 0,
};

export const SuperAdminDashboard: React.FC = () => {
  const [data, setData] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const d = await fetchDashboardSummary();
        if (!cancelled) setData(d);
      } catch {
        if (!cancelled) setData(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const kpis = { ...defaultKpis, ...(data?.super_admin as Record<string, number> | undefined) };
  const revenueTrend = (data?.revenue_trend as { month: string; sales: number; profit: number }[]) ?? [
    { month: 'Jan', sales: 0, profit: 0 },
  ];
  const branchData =
    (data?.branch_performance as { name: string; revenue: number; profit: number }[]) ?? [];
  const systemHealth =
    (data?.system_components as { name: string; value: number; color: string }[]) ?? [];
  const userGrowth = (data?.user_growth as { month: string; users: number }[]) ?? [];
  const recentActivity =
    (data?.recent_activity as { id: string; message: string; at: string }[]) ?? [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Revenue</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">
                PKR {(kpis.totalRevenue / 1000).toFixed(0)}K
              </h3>
              <div className="flex items-center gap-1 mt-2">
                <ArrowUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">12.5% from last month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <Banknote className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Profit</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">
                PKR {(kpis.totalProfit / 1000).toFixed(0)}K
              </h3>
              <div className="flex items-center gap-1 mt-2">
                <ArrowUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">8.2% from last month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Users</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{kpis.totalUsers}</h3>
              <div className="flex items-center gap-1 mt-2">
                <ArrowUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">5 new this month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">System Health</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{kpis.systemHealth}%</h3>
              <div className="flex items-center gap-1 mt-2">
                <Activity className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">All systems operational</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-teal-50 rounded-lg flex items-center justify-center">
              <Server className="w-6 h-6 text-teal-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Revenue Trend</h3>
              <p className="text-sm text-slate-600 mt-1">Last 6 months performance</p>
            </div>
            <Badge className="bg-blue-50 text-blue-700">2026</Badge>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Line type="monotone" dataKey="sales" stroke="#3b82f6" strokeWidth={2} />
              <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Branch Performance */}
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Branch Performance</h3>
              <p className="text-sm text-slate-600 mt-1">Revenue by location</p>
            </div>
            <Building2 className="w-5 h-5 text-slate-400" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={branchData.length ? branchData : [{ name: '—', revenue: 0, profit: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="revenue" fill="#3b82f6" />
              <Bar dataKey="profit" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Health Details */}
        <Card className="p-6 border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">System Components</h3>
          <div className="space-y-4">
            {(systemHealth.length ? systemHealth : [{ name: 'API', value: 0, color: '#64748b' }]).map((component) => (
              <div key={component.name}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-600">{component.name}</span>
                  <span className="text-sm font-semibold text-slate-900">{component.value}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, component.value)}%`,
                      backgroundColor: component.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* User Growth */}
        <Card className="p-6 border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">User Growth</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={userGrowth.length ? userGrowth : [{ month: 'Jan', users: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Line type="monotone" dataKey="users" stroke="#8b5cf6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Recent Activity */}
        <Card className="p-6 border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Activity</h3>
          <div className="space-y-4">
            {recentActivity.slice(0, 6).map((row) => (
              <div key={row.id} className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Banknote className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-slate-900">{row.message}</p>
                  <p className="text-xs text-slate-500">{new Date(row.at).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
          <Button variant="outline" className="w-full mt-4">
            View All Activity
          </Button>
        </Card>
      </div>
    </div>
  );
};
