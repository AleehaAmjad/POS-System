import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Factory, Plus, Search, FileText, Settings, TrendingUp } from 'lucide-react';
import { getBoms, getProductionOrders, type BomRow, type ProductionOrderRow } from '@/services/manufacturingService';

type ManufacturingActiveView = 'bom' | 'production-orders' | 'wip';

interface ManufacturingModuleProps {
  activeView?: ManufacturingActiveView | 'work-in-progress';
}

export const ManufacturingModule: React.FC<ManufacturingModuleProps> = ({ activeView }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<ManufacturingActiveView>(
    activeView === 'work-in-progress' ? 'wip' : activeView ?? 'production-orders'
  );
  const [productionOrders, setProductionOrders] = useState<ProductionOrderRow[]>([]);
  const [boms, setBoms] = useState<BomRow[]>([]);

  useEffect(() => {
    if (activeView) {
      setActiveTab(activeView === 'work-in-progress' ? 'wip' : activeView);
    }
  }, [activeView]);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const [po, bm] = await Promise.all([getProductionOrders(), getBoms()]);
        if (!c) {
          setProductionOrders(po);
          setBoms(bm);
        }
      } catch {
        if (!c) {
          setProductionOrders([]);
          setBoms([]);
        }
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const statusColors: Record<string, string> = {
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    planned: 'bg-yellow-100 text-yellow-700',
    active: 'bg-green-100 text-green-700',
    draft: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex-1 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input
              placeholder="Search by product name or order ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Active Orders</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">8</h3>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <Factory className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Completed Today</p>
              <h3 className="text-3xl font-bold text-green-600 mt-2">3</h3>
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
              <h3 className="text-3xl font-bold text-slate-900 mt-2">$45.6K</h3>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <Settings className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Efficiency</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">92.5%</h3>
            </div>
            <div className="w-12 h-12 bg-teal-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-teal-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs for BOM and Production Orders */}
      <Card className="p-6 border-slate-200">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ManufacturingActiveView)} className="w-full">
          <div className="flex items-center justify-between mb-6">
            <TabsList>
              <TabsTrigger value="production-orders">Production Orders</TabsTrigger>
              <TabsTrigger value="bom">Bill of Materials</TabsTrigger>
              <TabsTrigger value="wip">Work in Progress</TabsTrigger>
            </TabsList>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  New Order
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Production Order</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 py-4">
                  <div className="col-span-2">
                    <Label htmlFor="product">Product</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="product-a">Assembled Product A</SelectItem>
                        <SelectItem value="product-b">Assembled Product B</SelectItem>
                        <SelectItem value="product-c">Assembled Product C</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="quantity">Quantity</Label>
                    <Input id="quantity" type="number" placeholder="0" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input id="startDate" type="date" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="expectedDate">Expected Completion</Label>
                    <Input id="expectedDate" type="date" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="warehouse">Warehouse</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select warehouse" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="warehouse-a">Warehouse A</SelectItem>
                        <SelectItem value="warehouse-b">Warehouse B</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline">Cancel</Button>
                  <Button>Create Order</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Production Orders Tab */}
          <TabsContent value="production-orders" className="mt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>Expected Date</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productionOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.code}</TableCell>
                    <TableCell>{order.product_name}</TableCell>
                    <TableCell>{order.quantity}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[order.status]}>
                        {order.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>{order.start_date ?? '—'}</TableCell>
                    <TableCell>{order.expected_date ?? '—'}</TableCell>
                    <TableCell>
                      <div className="w-full">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-slate-600">
                            {order.status === 'completed' ? '100' : order.status === 'in_progress' ? '65' : '0'}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${order.status === 'completed'
                              ? 'bg-green-500'
                              : order.status === 'in_progress'
                                ? 'bg-blue-500'
                                : 'bg-slate-300'
                              }`}
                            style={{
                              width: `${order.status === 'completed' ? '100' : order.status === 'in_progress' ? '65' : '0'
                                }%`,
                            }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm">View</Button>
                        <Button variant="ghost" size="sm">Edit</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          {/* BOM Tab */}
          <TabsContent value="bom" className="mt-0">
            <div className="mb-4 flex justify-end">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    Create BOM
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl">
                  <DialogHeader>
                    <DialogTitle>Create Bill of Materials</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label htmlFor="bomProduct">Product Name</Label>
                      <Input id="bomProduct" placeholder="Enter product name" className="mt-1" />
                    </div>
                    <div>
                      <Label>Components</Label>
                      <div className="mt-2 space-y-2">
                        <div className="grid grid-cols-4 gap-2">
                          <Input placeholder="Component name" className="col-span-2" />
                          <Input type="number" placeholder="Quantity" />
                          <Input type="number" placeholder="Cost" />
                        </div>
                        <Button variant="outline" size="sm">
                          <Plus className="w-4 h-4 mr-2" />
                          Add Component
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline">Cancel</Button>
                    <Button>Create BOM</Button>
                  </div>
                </DialogContent>
              </Dialog>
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
                {boms.map((bom) => (
                  <TableRow key={bom.id}>
                    <TableCell className="font-medium">{bom.code}</TableCell>
                    <TableCell>{bom.product_name}</TableCell>
                    <TableCell>{bom.components_count} components</TableCell>
                    <TableCell>{Number(bom.total_cost || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[bom.status]}>
                        {bom.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm">View</Button>
                        <Button variant="ghost" size="sm">Edit</Button>
                        <Button variant="ghost" size="sm">Duplicate</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          {/* WIP Tab */}
          <TabsContent value="wip" className="mt-0">
            <div className="space-y-4">
              <Card className="p-6 border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-slate-900">Work in Progress Overview</h4>
                  <Badge className="bg-blue-100 text-blue-700">8 Active Jobs</Badge>
                </div>
                <div className="grid grid-cols-3 gap-6">
                  <div>
                    <p className="text-sm text-slate-600">Total WIP Value</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">$45,600</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Materials Used</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">$28,400</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Labor Cost</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">$12,200</p>
                  </div>
                </div>
              </Card>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Materials Cost</TableHead>
                    <TableHead>Labor Cost</TableHead>
                    <TableHead>Total Cost</TableHead>
                    <TableHead>Progress</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">PO-001</TableCell>
                    <TableCell>Assembled Product A</TableCell>
                    <TableCell>
                      <Badge variant="secondary">Assembly</Badge>
                    </TableCell>
                    <TableCell>$12,450</TableCell>
                    <TableCell>$4,200</TableCell>
                    <TableCell>$16,650</TableCell>
                    <TableCell>65%</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">PO-003</TableCell>
                    <TableCell>Assembled Product C</TableCell>
                    <TableCell>
                      <Badge variant="secondary">Planning</Badge>
                    </TableCell>
                    <TableCell>$15,950</TableCell>
                    <TableCell>$8,000</TableCell>
                    <TableCell>$23,950</TableCell>
                    <TableCell>15%</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};
