import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Banknote, ShoppingCart, TrendingUp, Clock } from 'lucide-react';
import { fetchDashboardSummary, type DashboardSummary } from '@/services/dashboardService';

const defaultCashier = {
  todaySales: 0,
  transactionsToday: 0,
  pendingPayments: 0,
  averageTicket: 0,
};

export const CashierDashboard: React.FC = () => {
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

  const kpis = { ...defaultCashier, ...(data?.cashier as Record<string, number> | undefined) };
  const recentTransactions =
    (data?.recent_transactions as {
      id: string;
      date: string;
      customer: string;
      items: number;
      amount: number;
      status: string;
    }[]) ?? [];
  const topProducts = (data?.top_products_today as { name: string; qty: number }[]) ?? [];

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-4">
        <Button size="lg" className="h-20 text-lg">
          <ShoppingCart className="w-6 h-6 mr-2" />
          Sales Records
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Today's Sales</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">
                PKR {kpis.todaySales.toLocaleString()}
              </h3>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <Banknote className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Transactions</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{kpis.transactionsToday}</h3>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <ShoppingCart className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Avg. Ticket</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">
                PKR {kpis.averageTicket.toFixed(2)}
              </h3>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Pending Payments</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{kpis.pendingPayments}</h3>
            </div>
            <div className="w-12 h-12 bg-orange-50 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card className="p-6 border-slate-200">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-slate-900">Recent Transactions</h3>
          <Button variant="outline" size="sm">
            View All
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentTransactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-slate-400 py-8">
                  No transactions found
                </TableCell>
              </TableRow>
            ) : (
              recentTransactions.slice(0, 5).map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell className="font-medium">{transaction.id}</TableCell>
                  <TableCell>{transaction.date}</TableCell>
                  <TableCell>{transaction.customer}</TableCell>
                  <TableCell>{transaction.items}</TableCell>
                  <TableCell>PKR {transaction.amount.toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge
                      className={
                        transaction.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : transaction.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                      }
                    >
                      {transaction.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm">
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 border-slate-200">
          <h4 className="text-sm font-medium text-slate-600 mb-4">Payment Methods Today</h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Cash</span>
              <Badge className="bg-green-100 text-green-700">All transactions</Badge>
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <h4 className="text-sm font-medium text-slate-600 mb-4">Top Products Today</h4>
          <div className="space-y-3">
            {topProducts.length > 0 ? (
              topProducts.map((p) => (
                <div key={p.name} className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">{p.name}</span>
                  <Badge variant="secondary">{p.qty} sold</Badge>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No sales yet today</p>
            )}
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <h4 className="text-sm font-medium text-slate-600 mb-4">Shift Summary</h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Start Time</span>
              <span className="text-sm font-semibold text-slate-900">09:00 AM</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Duration</span>
              <span className="text-sm font-semibold text-slate-900">—</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Status</span>
              <Badge className="bg-green-100 text-green-700">Active</Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
