import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Package, AlertTriangle, TrendingUp, Warehouse, ArrowUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { fetchDashboardSummary, type DashboardSummary } from '@/services/dashboardService';
import { getInventoryItems } from '@/services/posService';
import type { InventoryProductItem } from '@/types/inventory';

const defaultInv = {
  totalItems: 0,
  lowStockItems: 0,
  pendingTransfers: 0,
  stockValue: 0,
};

export const InventoryOfficerDashboard: React.FC = () => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [inventory, setInventory] = useState<InventoryProductItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dash, items] = await Promise.all([fetchDashboardSummary(), getInventoryItems()]);
        if (!cancelled) {
          setData(dash);
          setInventory(items);
        }
      } catch {
        if (!cancelled) {
          setData(null);
          setInventory([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const kpis = { ...defaultInv, ...(data?.inventory_officer as Record<string, number> | undefined) };

  const lowStockItems = inventory.filter((item) => {
    const rl = item.reorderLevel ?? (item as { reorder_level?: number }).reorder_level ?? 0;
    return item.quantity < rl;
  });

  const stockMovement =
    (data?.stock_movement as { date: string; inbound: number; outbound: number }[]) ?? [];
  const categoryDistribution =
    (data?.category_distribution as { category: string; items: number; value: number }[]) ?? [];

  return (
    <div className="space-y-6">
      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <Card className="p-4 border-orange-200 bg-orange-50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-semibold text-orange-900">Urgent: Low Stock Items</h4>
              <p className="text-sm text-orange-700 mt-1">
                {lowStockItems.length} items require immediate restocking
              </p>
            </div>
            <Button size="sm" className="bg-orange-600 hover:bg-orange-700">
              Create Purchase Order
            </Button>
          </div>
        </Card>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Items</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{kpis.totalItems}</h3>
              <div className="flex items-center gap-1 mt-2">
                <ArrowUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">Live from inventory</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Low Stock Items</p>
              <h3 className="text-3xl font-bold text-orange-600 mt-2">{kpis.lowStockItems}</h3>
              <div className="flex items-center gap-1 mt-2">
                <AlertTriangle className="w-4 h-4 text-orange-600" />
                <span className="text-sm text-orange-600">Needs attention</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-orange-50 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Stock Value</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">
                PKR {(kpis.stockValue / 1000).toFixed(0)}K
              </h3>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">Store total</span>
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
              <p className="text-sm text-slate-600">Pending Transfers</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{kpis.pendingTransfers}</h3>
              <div className="flex items-center gap-1 mt-2">
                <Warehouse className="w-4 h-4 text-blue-600" />
                <span className="text-sm text-slate-600">Between warehouses</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <Warehouse className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Stock Movement</h3>
              <p className="text-sm text-slate-600 mt-1">Last 7 days</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={stockMovement.length ? stockMovement : [{ date: '—', inbound: 0, outbound: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Line type="monotone" dataKey="inbound" stroke="#10b981" strokeWidth={2} name="Inbound" />
              <Line type="monotone" dataKey="outbound" stroke="#ef4444" strokeWidth={2} name="Outbound" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Inventory by Category</h3>
              <p className="text-sm text-slate-600 mt-1">Distribution overview</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={
                categoryDistribution.length
                  ? categoryDistribution
                  : [{ category: '—', items: 0, value: 0 }]
              }
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="category" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="items" fill="#3b82f6" name="Items" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Low Stock Items Table */}
      <Card className="p-6 border-slate-200">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-slate-900">Low Stock Items</h3>
          <Button variant="outline" size="sm">
            View All Inventory
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Current Stock</TableHead>
              <TableHead>Reorder Level</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lowStockItems.map((item) => {
              const cat =
                typeof item.category === 'object' && item.category != null
                  ? (item.category as { name?: string }).name
                  : String(item.category ?? '');
              const rl = item.reorderLevel ?? (item as { reorder_level?: number }).reorder_level ?? 0;
              return (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.sku}</TableCell>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>
                    <Badge className="bg-orange-100 text-orange-700">{item.quantity} units</Badge>
                  </TableCell>
                  <TableCell>{rl}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{cat || '—'}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm">
                      Reorder
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 border-slate-200">
          <h4 className="text-sm font-medium text-slate-600 mb-4">Recent Transfers</h4>
          <div className="space-y-3">
            <p className="text-sm text-slate-500">No transfer records yet.</p>
          </div>
          <Button variant="outline" className="w-full mt-4" size="sm">
            View All Transfers
          </Button>
        </Card>

        <Card className="p-6 border-slate-200">
          <h4 className="text-sm font-medium text-slate-600 mb-4">Top Moving Items</h4>
          <div className="space-y-3">
            <p className="text-sm text-slate-500">Connect sales velocity API to populate.</p>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <h4 className="text-sm font-medium text-slate-600 mb-4">Warehouse Status</h4>
          <div className="space-y-3">
            <p className="text-sm text-slate-500">Single-store tenant — warehouse metrics optional.</p>
          </div>
        </Card>
      </div>
    </div>
  );
};
