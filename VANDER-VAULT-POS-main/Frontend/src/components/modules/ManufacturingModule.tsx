import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/app/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/app/components/ui/alert-dialog';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Factory, Plus, Search, Settings, TrendingUp, Edit, Trash2, Play, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  type BomLineInput,
  type BomPayload,
  type BomRow,
  type ProductionOrderPayload,
  type ProductionOrderRow,
  type WipSummary,
  completeOrder,
  createBom,
  createProductionOrder,
  deleteBom,
  deleteProductionOrder,
  getApiErrorMessage,
  getBom,
  getBoms,
  getProductionOrders,
  getWipSummary,
  startOrder,
  updateBom,
  updateProductionOrder,
} from '@/services/manufacturingService';

type ManufacturingActiveView = 'bom' | 'production-orders' | 'wip';

interface ManufacturingModuleProps {
  activeView?: ManufacturingActiveView | 'work-in-progress';
}

const statusColors: Record<string, string> = {
  in_progress: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  planned: 'bg-yellow-100 text-yellow-700',
  active: 'bg-green-100 text-green-700',
  draft: 'bg-slate-100 text-slate-700',
};

const emptyBomLine = (): BomLineInput => ({
  component_name: '',
  quantity: '1',
  unit_cost: '0',
});

const defaultBomForm = (): BomPayload => ({
  code: '',
  product_name: '',
  status: 'active',
  lines: [emptyBomLine()],
});

const defaultPoForm = (): ProductionOrderPayload => ({
  code: '',
  product_name: '',
  bom: null,
  quantity: 1,
  standard_cost_per_unit: '0',
  expected_date: null,
  status: 'planned',
});

function formatPkr(n: number) {
  return `PKR ${n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function lineTotal(line: BomLineInput) {
  return Number(line.quantity || 0) * Number(line.unit_cost || 0);
}

function bomFormTotal(lines: BomLineInput[]) {
  return lines.reduce((sum, ln) => sum + lineTotal(ln), 0);
}

function statusLabel(status: string) {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function remainingQty(order: { quantity: number; progress_percent: number }) {
  const done = Math.floor((order.quantity * order.progress_percent) / 100);
  return Math.max(0, order.quantity - done);
}

export const ManufacturingModule: React.FC<ManufacturingModuleProps> = ({ activeView }) => {
  const location = useLocation();
  const resolvedTab = useMemo((): ManufacturingActiveView => {
    if (activeView === 'work-in-progress') return 'wip';
    if (activeView) return activeView;
    if (location.pathname.includes('/bom')) return 'bom';
    if (location.pathname.includes('/work-in-progress')) return 'wip';
    return 'production-orders';
  }, [activeView, location.pathname]);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<ManufacturingActiveView>(resolvedTab);
  const [productionOrders, setProductionOrders] = useState<ProductionOrderRow[]>([]);
  const [boms, setBoms] = useState<BomRow[]>([]);
  const [wipSummary, setWipSummary] = useState<WipSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [showBomForm, setShowBomForm] = useState(false);
  const [editingBom, setEditingBom] = useState<BomRow | null>(null);
  const [bomForm, setBomForm] = useState<BomPayload>(defaultBomForm());

  const [showPoForm, setShowPoForm] = useState(false);
  const [editingPo, setEditingPo] = useState<ProductionOrderRow | null>(null);
  const [poForm, setPoForm] = useState<ProductionOrderPayload>(defaultPoForm());

  const [deleteTarget, setDeleteTarget] = useState<{ type: 'bom' | 'po'; id: number; label: string } | null>(
    null,
  );

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [orders, bomList, wip] = await Promise.all([
        getProductionOrders(),
        getBoms(),
        getWipSummary(),
      ]);
      setProductionOrders(orders);
      setBoms(bomList);
      setWipSummary(wip);
    } catch {
      toast.error('Failed to load manufacturing data');
      setProductionOrders([]);
      setBoms([]);
      setWipSummary(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setActiveTab(resolvedTab);
  }, [resolvedTab]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return productionOrders;
    return productionOrders.filter(
      (o) => o.code.toLowerCase().includes(q) || o.product_name.toLowerCase().includes(q),
    );
  }, [productionOrders, searchTerm]);

  const filteredBoms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return boms;
    return boms.filter(
      (b) => b.code.toLowerCase().includes(q) || b.product_name.toLowerCase().includes(q),
    );
  }, [boms, searchTerm]);

  const activeCount = productionOrders.filter((o) => o.status !== 'completed').length;
  const completedCount = productionOrders.filter((o) => o.status === 'completed').length;
  const inProgressCount = productionOrders.filter((o) => o.status === 'in_progress').length;
  const efficiency =
    productionOrders.length > 0
      ? Math.round((completedCount / productionOrders.length) * 1000) / 10
      : 0;

  const openCreateBom = () => {
    setEditingBom(null);
    setBomForm(defaultBomForm());
    setShowBomForm(true);
  };

  const openEditBom = async (bom: BomRow) => {
    try {
      const full = await getBom(bom.id);
      setEditingBom(full);
      setBomForm({
        code: full.code,
        product_name: full.product_name,
        status: full.status as 'active' | 'draft',
        lines:
          full.lines?.length
            ? full.lines.map((ln) => ({
                component_name: ln.component_name,
                quantity: ln.quantity,
                unit_cost: ln.unit_cost,
                product: ln.product,
              }))
            : [emptyBomLine()],
      });
      setShowBomForm(true);
    } catch {
      toast.error('Failed to load BOM details');
    }
  };

  const saveBom = async () => {
    if (!bomForm.code.trim() || !bomForm.product_name.trim()) {
      toast.error('BOM code and product name are required');
      return;
    }
    const validLines = bomForm.lines.filter((ln) => ln.component_name.trim());
    if (!validLines.length) {
      toast.error('Add at least one component');
      return;
    }
    const payload: BomPayload = { ...bomForm, lines: validLines };
    try {
      if (editingBom) {
        await updateBom(editingBom.id, payload);
        toast.success('BOM updated');
      } else {
        await createBom(payload);
        toast.success('BOM created');
      }
      setShowBomForm(false);
      await loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to save BOM'));
    }
  };

  const openCreatePo = () => {
    setEditingPo(null);
    setPoForm(defaultPoForm());
    setShowPoForm(true);
  };

  const openEditPo = (order: ProductionOrderRow) => {
    setEditingPo(order);
    setPoForm({
      code: order.code,
      product_name: order.product_name,
      bom: order.bom,
      quantity: order.quantity,
      standard_cost_per_unit: order.standard_cost_per_unit,
      progress_percent: order.progress_percent,
      materials_cost: order.materials_cost,
      labor_cost: order.labor_cost,
      expected_date: order.expected_date,
      start_date: order.start_date,
    });
    setShowPoForm(true);
  };

  const onBomSelect = (bomId: string) => {
    const id = bomId === 'none' ? null : Number(bomId);
    const bom = boms.find((b) => b.id === id);
    setPoForm((prev) => ({
      ...prev,
      bom: id,
      product_name: bom ? bom.product_name : prev.product_name,
      standard_cost_per_unit: bom ? bom.total_cost : prev.standard_cost_per_unit,
    }));
  };

  const savePo = async () => {
    if (!poForm.code.trim() || !poForm.product_name.trim()) {
      toast.error('Order code and product name are required');
      return;
    }
    if (!poForm.quantity || poForm.quantity < 1) {
      toast.error('Quantity must be at least 1');
      return;
    }
    try {
      if (editingPo) {
        await updateProductionOrder(editingPo.id, poForm);
        toast.success('Production order updated');
      } else {
        await createProductionOrder(poForm);
        toast.success('Production order created');
      }
      setShowPoForm(false);
      await loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to save production order'));
    }
  };

  const handleStart = async (order: ProductionOrderRow) => {
    try {
      await startOrder(order.id);
      toast.success(`Order ${order.code} started`);
      await loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to start order'));
    }
  };

  const handleComplete = async (order: ProductionOrderRow) => {
    try {
      await completeOrder(order.id);
      toast.success(`Order ${order.code} completed`);
      await loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to complete order'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'bom') {
        await deleteBom(deleteTarget.id);
        toast.success('BOM deleted');
      } else {
        await deleteProductionOrder(deleteTarget.id);
        toast.success('Production order deleted');
      }
      setDeleteTarget(null);
      await loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Delete failed'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex-1 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input
              placeholder="Search by product name or order / BOM code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        {isLoading && <span className="text-sm text-slate-500">Loading…</span>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Active Orders</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{activeCount}</h3>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <Factory className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Completed Orders</p>
              <h3 className="text-3xl font-bold text-green-600 mt-2">{completedCount}</h3>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">WIP Value</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">
                {formatPkr(wipSummary?.total_wip_value ?? 0)}
              </h3>
              <p className="text-xs text-slate-500 mt-1">{inProgressCount} in progress</p>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <Settings className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Completion Rate</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{efficiency}%</h3>
            </div>
            <div className="w-12 h-12 bg-teal-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-teal-600" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6 border-slate-200">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ManufacturingActiveView)} className="w-full">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <TabsList>
              <TabsTrigger value="production-orders">Production Orders</TabsTrigger>
              <TabsTrigger value="bom">Bill of Materials</TabsTrigger>
              <TabsTrigger value="wip">Work in Progress</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="production-orders" className="mt-0 space-y-4">
            <div className="flex justify-end">
              <Button type="button" onClick={openCreatePo}>
                <Plus className="w-4 h-4 mr-2" />
                New Order
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>BOM</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Start</TableHead>
                  <TableHead>Expected</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => {
                  const progress = order.status === 'completed' ? 100 : order.progress_percent;
                  return (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.code}</TableCell>
                      <TableCell>{order.product_name}</TableCell>
                      <TableCell>{order.bom_code || '—'}</TableCell>
                      <TableCell>{order.quantity}</TableCell>
                      <TableCell>
                        <Badge className={statusColors[order.status]}>{statusLabel(order.status)}</Badge>
                      </TableCell>
                      <TableCell>{order.start_date || '—'}</TableCell>
                      <TableCell>{order.expected_date || '—'}</TableCell>
                      <TableCell className="min-w-[120px]">
                        <span className="text-xs text-slate-600">{progress}%</span>
                        <div className="w-full bg-slate-100 rounded-full h-2 mt-1">
                          <div
                            className={`h-2 rounded-full ${
                              order.status === 'completed'
                                ? 'bg-green-500'
                                : order.status === 'in_progress'
                                  ? 'bg-blue-500'
                                  : 'bg-slate-300'
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {order.status === 'planned' && (
                            <Button type="button" variant="outline" size="sm" onClick={() => handleStart(order)}>
                              <Play className="w-3 h-3 mr-1" />
                              Start
                            </Button>
                          )}
                          {order.status === 'in_progress' && (
                            <Button type="button" variant="outline" size="sm" onClick={() => handleComplete(order)}>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Complete
                            </Button>
                          )}
                          <Button type="button" variant="ghost" size="sm" onClick={() => openEditPo(order)}>
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setDeleteTarget({ type: 'po', id: order.id, label: order.code })
                            }
                          >
                            <Trash2 className="w-3 h-3 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!filteredOrders.length && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-slate-500 py-8">
                      No production orders found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="bom" className="mt-0 space-y-4">
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={openCreateBom}>
                <Plus className="w-4 h-4 mr-2" />
                Create BOM
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>BOM ID</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Components</TableHead>
                  <TableHead>Total Cost</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBoms.map((bom) => (
                  <TableRow key={bom.id}>
                    <TableCell className="font-medium">{bom.code}</TableCell>
                    <TableCell>{bom.product_name}</TableCell>
                    <TableCell>{bom.components_count} components</TableCell>
                    <TableCell>{formatPkr(Number(bom.total_cost))}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[bom.status]}>{statusLabel(bom.status)}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button type="button" variant="ghost" size="sm" onClick={() => openEditBom(bom)}>
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget({ type: 'bom', id: bom.id, label: bom.code })}
                        >
                          <Trash2 className="w-3 h-3 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!filteredBoms.length && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-slate-500 py-8">
                      No bills of materials found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="wip" className="mt-0">
            <div className="space-y-4">
              <Card className="p-6 border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-slate-900">Work in Progress Overview</h4>
                  <Badge className="bg-blue-100 text-blue-700">
                    {wipSummary?.active_jobs ?? 0} Active Jobs
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <p className="text-sm text-slate-600">Total WIP Value</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      {formatPkr(wipSummary?.total_wip_value ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Materials</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      {formatPkr(wipSummary?.total_materials_cost ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Labor</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      {formatPkr(wipSummary?.total_labor_cost ?? 0)}
                    </p>
                  </div>
                </div>
              </Card>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Qty / Remaining</TableHead>
                    <TableHead>Materials</TableHead>
                    <TableHead>Labor</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Progress</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(wipSummary?.orders ?? []).map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.code}</TableCell>
                      <TableCell>{row.product_name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{row.stage}</Badge>
                      </TableCell>
                      <TableCell>
                        {row.quantity} / {remainingQty(row)}
                      </TableCell>
                      <TableCell>{formatPkr(row.materials_cost)}</TableCell>
                      <TableCell>{formatPkr(row.labor_cost)}</TableCell>
                      <TableCell>{formatPkr(row.total_cost)}</TableCell>
                      <TableCell>{row.progress_percent}%</TableCell>
                    </TableRow>
                  ))}
                  {!(wipSummary?.orders?.length) && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-slate-500 py-8">
                        No active work in progress.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </Card>

      {/* BOM form */}
      <Dialog open={showBomForm} onOpenChange={setShowBomForm}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBom ? 'Edit Bill of Materials' : 'Create Bill of Materials'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>BOM Code</Label>
                <Input
                  className="mt-1"
                  value={bomForm.code}
                  onChange={(e) => setBomForm({ ...bomForm, code: e.target.value })}
                  placeholder="BOM-001"
                />
              </div>
              <div>
                <Label>Status</Label>
                <Select
                  value={bomForm.status}
                  onValueChange={(v) => setBomForm({ ...bomForm, status: v as 'active' | 'draft' })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Product Name</Label>
              <Input
                className="mt-1"
                value={bomForm.product_name}
                onChange={(e) => setBomForm({ ...bomForm, product_name: e.target.value })}
              />
            </div>
            <div>
              <Label>Components</Label>
              <div className="mt-2 space-y-2">
                {bomForm.lines.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                    <Input
                      className="col-span-5"
                      placeholder="Component name"
                      value={line.component_name}
                      onChange={(e) => {
                        const lines = [...bomForm.lines];
                        lines[idx] = { ...lines[idx], component_name: e.target.value };
                        setBomForm({ ...bomForm, lines });
                      }}
                    />
                    <Input
                      className="col-span-2"
                      type="number"
                      min="0"
                      step="0.001"
                      placeholder="Qty"
                      value={line.quantity}
                      onChange={(e) => {
                        const lines = [...bomForm.lines];
                        lines[idx] = { ...lines[idx], quantity: e.target.value };
                        setBomForm({ ...bomForm, lines });
                      }}
                    />
                    <Input
                      className="col-span-2"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Unit cost"
                      value={line.unit_cost}
                      onChange={(e) => {
                        const lines = [...bomForm.lines];
                        lines[idx] = { ...lines[idx], unit_cost: e.target.value };
                        setBomForm({ ...bomForm, lines });
                      }}
                    />
                    <span className="col-span-2 text-sm text-slate-600 pb-2">
                      {formatPkr(lineTotal(line))}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="col-span-1"
                      disabled={bomForm.lines.length <= 1}
                      onClick={() => {
                        const lines = bomForm.lines.filter((_, i) => i !== idx);
                        setBomForm({ ...bomForm, lines: lines.length ? lines : [emptyBomLine()] });
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBomForm({ ...bomForm, lines: [...bomForm.lines, emptyBomLine()] })}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Component
                </Button>
              </div>
              <p className="text-sm font-medium text-slate-700 mt-2">
                Estimated total: {formatPkr(bomFormTotal(bomForm.lines))}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowBomForm(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={saveBom}>
              {editingBom ? 'Save Changes' : 'Create BOM'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Production order form */}
      <Dialog open={showPoForm} onOpenChange={setShowPoForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingPo ? 'Edit Production Order' : 'Create Production Order'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div>
              <Label>Order Code</Label>
              <Input
                className="mt-1"
                value={poForm.code}
                onChange={(e) => setPoForm({ ...poForm, code: e.target.value })}
                disabled={!!editingPo}
              />
            </div>
            <div>
              <Label>Link BOM</Label>
              <Select
                value={poForm.bom ? String(poForm.bom) : 'none'}
                onValueChange={onBomSelect}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {boms
                    .filter((b) => b.status === 'active')
                    .map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.code} — {b.product_name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Product Name</Label>
              <Input
                className="mt-1"
                value={poForm.product_name}
                onChange={(e) => setPoForm({ ...poForm, product_name: e.target.value })}
              />
            </div>
            <div>
              <Label>Quantity</Label>
              <Input
                className="mt-1"
                type="number"
                min={1}
                value={poForm.quantity}
                onChange={(e) => setPoForm({ ...poForm, quantity: Number(e.target.value) || 0 })}
              />
            </div>
            <div>
              <Label>Standard Cost / Unit</Label>
              <Input
                className="mt-1"
                type="number"
                min={0}
                step="0.01"
                value={poForm.standard_cost_per_unit}
                onChange={(e) => setPoForm({ ...poForm, standard_cost_per_unit: e.target.value })}
              />
            </div>
            <div>
              <Label>Expected Completion</Label>
              <Input
                className="mt-1"
                type="date"
                value={poForm.expected_date || ''}
                onChange={(e) =>
                  setPoForm({ ...poForm, expected_date: e.target.value || null })
                }
              />
            </div>
            {editingPo && (
              <>
                <div>
                  <Label>Progress %</Label>
                  <Input
                    className="mt-1"
                    type="number"
                    min={0}
                    max={100}
                    value={poForm.progress_percent ?? 0}
                    onChange={(e) =>
                      setPoForm({ ...poForm, progress_percent: Number(e.target.value) })
                    }
                    disabled={editingPo.status === 'completed'}
                  />
                </div>
                <div>
                  <Label>Materials Cost</Label>
                  <Input
                    className="mt-1"
                    type="number"
                    min={0}
                    step="0.01"
                    value={poForm.materials_cost ?? '0'}
                    onChange={(e) => setPoForm({ ...poForm, materials_cost: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Labor Cost</Label>
                  <Input
                    className="mt-1"
                    type="number"
                    min={0}
                    step="0.01"
                    value={poForm.labor_cost ?? '0'}
                    onChange={(e) => setPoForm({ ...poForm, labor_cost: e.target.value })}
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowPoForm(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={savePo}>
              {editingPo ? 'Save Changes' : 'Create Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm delete</AlertDialogTitle>
            <AlertDialogDescription>
              Delete {deleteTarget?.label}? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
