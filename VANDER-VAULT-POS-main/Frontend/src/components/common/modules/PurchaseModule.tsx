import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Filter, Edit, Trash2, Eye } from 'lucide-react';
import { getPurchaseOrders, getVendors, type PurchaseOrder, type Vendor } from '@/services/procurementService';

export type PurchaseActiveView = 'purchase-orders' | 'vendors';

function formatPkr(n: number) {
  return `PKR ${n.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
}

const poStatusStyles: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600',
  sent: 'bg-blue-100 text-blue-700',
  received: 'bg-green-100 text-green-700',
};

const poStatusLabel: Record<string, string> = {
  draft: 'Draft',
  sent: 'Sent',
  received: 'Received',
};

const vendorStatusStyles: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  inactive: 'bg-slate-100 text-slate-700',
  cancelled: 'bg-red-100 text-red-700',
};

type PORecord = {
  id: string;
  vendor: string;
  orderDate: string;
  expectedDate: string;
  items: number;
  totalAmount: number;
  status: string;
};

type VendorRecord = Vendor & { contactPerson: string; taxId: string };

function mapPo(po: PurchaseOrder): PORecord {
  return {
    id: String(po.po_number),
    vendor: String(po.vendor_name ?? ''),
    orderDate: String(po.order_date ?? ''),
    expectedDate: String(po.expected_delivery_date ?? ''),
    items: Number(po.items_count ?? 0),
    totalAmount: Number(po.total_amount ?? 0),
    status: String(po.status ?? ''),
  };
}

function mapVendor(v: Vendor): VendorRecord {
  return { ...v, contactPerson: v.contact_person, taxId: v.tax_id };
}

function isPORecord(x: unknown): x is PORecord {
  return typeof x === 'object' && x !== null && 'orderDate' in x && 'expectedDate' in x;
}

function isVendorRecord(x: unknown): x is VendorRecord {
  return typeof x === 'object' && x !== null && 'contactPerson' in x && 'tax_id' in x;
}

interface PurchaseModuleProps {
  activeView: PurchaseActiveView;
}

export const PurchaseModule: React.FC<PurchaseModuleProps> = ({ activeView }) => {
  const [poSearch, setPoSearch] = useState('');
  const [vendorSearch, setVendorSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedItem, setSelectedItem] = useState<unknown>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [purchaseOrders, setPurchaseOrders] = useState<PORecord[]>([]);
  const [vendors, setVendors] = useState<VendorRecord[]>([]);

  useEffect(() => {
    setStatusFilter('all');
  }, [activeView]);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const [pos, vends] = await Promise.all([getPurchaseOrders(), getVendors()]);
        if (!c) {
          setPurchaseOrders(pos.map(mapPo));
          setVendors(vends.map(mapVendor));
        }
      } catch {
        if (!c) {
          setPurchaseOrders([]);
          setVendors([]);
        }
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const filteredPurchaseOrders = purchaseOrders.filter((po) => {
    const matchesSearch =
      po.id.toLowerCase().includes(poSearch.toLowerCase()) ||
      po.vendor.toLowerCase().includes(poSearch.toLowerCase());
    const matchesStatus = statusFilter === 'all' || po.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredVendors = vendors.filter((vendor) => {
    const matchesSearch =
      vendor.name.toLowerCase().includes(vendorSearch.toLowerCase()) ||
      vendor.contactPerson.toLowerCase().includes(vendorSearch.toLowerCase()) ||
      vendor.email.toLowerCase().includes(vendorSearch.toLowerCase());
    const matchesStatus = statusFilter === 'all' || vendor.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleDeleteClick = (item: unknown) => {
    setSelectedItem(item);
    setShowDetailDialog(false);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = () => {
    setShowDeleteDialog(false);
    setSelectedItem(null);
  };

  const handleViewDetail = (item: unknown) => {
    setSelectedItem(item);
    setShowDetailDialog(true);
  };

  if (activeView === 'purchase-orders') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
          <Dialog>
            <DialogTrigger asChild>
              <Button className="bg-slate-900 text-white hover:bg-slate-800">
                <Plus className="mr-2 h-4 w-4" />
                Create PO
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Purchase Order</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="poNumber">PO Number</Label>
                    <Input id="poNumber" placeholder="PO-2026-XXX" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="vendor">Vendor</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select vendor" />
                      </SelectTrigger>
                      <SelectContent>
                        {vendors
                          .filter((v) => v.status === 'active')
                          .map((vendor) => (
                            <SelectItem key={vendor.id} value={vendor.id}>
                              {vendor.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="orderDate">Order Date</Label>
                    <Input id="orderDate" type="date" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="expectedDate">Expected Delivery Date</Label>
                    <Input id="expectedDate" type="date" className="mt-1" />
                  </div>
                </div>

                <div>
                  <Label>Line Items</Label>
                  <div className="mt-2 space-y-2">
                    <div className="grid grid-cols-5 gap-2 text-sm font-medium text-slate-600">
                      <div className="col-span-2">Product</div>
                      <div>Quantity</div>
                      <div>Unit Price</div>
                      <div>Total</div>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      <Input placeholder="Search product" className="col-span-2" />
                      <Input type="number" placeholder="0" />
                      <Input type="number" placeholder="0.00" step="0.01" />
                      <Input placeholder={formatPkr(0)} disabled />
                    </div>
                    <Button variant="outline" size="sm">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Row
                    </Button>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div />
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Subtotal:</span>
                        <span>{formatPkr(0)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Tax (10%):</span>
                        <span>{formatPkr(0)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2 text-lg font-bold">
                        <span>Grand Total:</span>
                        <span>{formatPkr(0)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select defaultValue="draft">
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="sent">Sent</SelectItem>
                      <SelectItem value="received">Received</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline">Cancel</Button>
                <Button>Save Purchase Order</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-slate-200 p-4">
          <div className="mb-4 flex flex-wrap gap-4">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search by PO Number or Vendor..."
                value={poSearch}
                onChange={(e) => setPoSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="received">Received</SelectItem>
              </SelectContent>
            </Select>
            <Input type="date" className="w-40" />
            <Input type="date" className="w-40" />
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="whitespace-nowrap">PO Number</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="whitespace-nowrap">Date</TableHead>
                  <TableHead className="whitespace-nowrap">Expected Delivery</TableHead>
                  <TableHead className="text-center">Items</TableHead>
                  <TableHead className="whitespace-nowrap">Total Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPurchaseOrders.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell className="font-medium">{po.id}</TableCell>
                    <TableCell>{po.vendor}</TableCell>
                    <TableCell className="whitespace-nowrap text-slate-600">{po.orderDate}</TableCell>
                    <TableCell className="whitespace-nowrap text-slate-600">{po.expectedDate}</TableCell>
                    <TableCell className="text-center">{po.items}</TableCell>
                    <TableCell className="font-medium">{formatPkr(po.totalAmount)}</TableCell>
                    <TableCell>
                      <Badge className={poStatusStyles[po.status] ?? 'bg-slate-100 text-slate-600'}>
                        {poStatusLabel[po.status] ?? po.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleViewDetail(po)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Purchase order details</DialogTitle>
            </DialogHeader>
            {isPORecord(selectedItem) && (
              <div className="grid gap-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">PO Number</span>
                  <span className="font-medium">{selectedItem.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vendor</span>
                  <span className="font-medium">{selectedItem.vendor}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date</span>
                  <span>{selectedItem.orderDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Expected delivery</span>
                  <span>{selectedItem.expectedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Items</span>
                  <span>{selectedItem.items}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total</span>
                  <span className="font-semibold">{formatPkr(selectedItem.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <Badge className={poStatusStyles[selectedItem.status]}>
                    {poStatusLabel[selectedItem.status] ?? selectedItem.status}
                  </Badge>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDetailDialog(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this purchase order?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the selected record.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  /* Vendors */
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
        <Dialog>
          <DialogTrigger asChild>
            <Button className="bg-slate-900 text-white hover:bg-slate-800">
              <Plus className="mr-2 h-4 w-4" />
              Add Vendor
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Vendor</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div>
                <Label htmlFor="vendorName">Vendor Name</Label>
                <Input id="vendorName" placeholder="Enter vendor name" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="contactPerson">Contact Person</Label>
                <Input id="contactPerson" placeholder="Enter contact person" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="email@vendor.com" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" placeholder="+1234567890" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="taxId">Tax ID</Label>
                <Input id="taxId" placeholder="TAX-XXX-XXX" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="vendorStatus">Status</Label>
                <Select defaultValue="active">
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" placeholder="Enter full address" className="mt-1" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline">Cancel</Button>
              <Button>Add Vendor</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-slate-200 p-4">
        <div className="mb-4 flex flex-wrap gap-4">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search by Vendor or Contact Person..."
              value={vendorSearch}
              onChange={(e) => setVendorSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-100">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Vendor Name</TableHead>
                <TableHead>Contact Person</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Tax ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVendors.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell className="font-medium">{vendor.name}</TableCell>
                  <TableCell>{vendor.contactPerson}</TableCell>
                  <TableCell>{vendor.email}</TableCell>
                  <TableCell>{vendor.phone}</TableCell>
                  <TableCell>{vendor.taxId}</TableCell>
                  <TableCell>
                    <Badge className={vendorStatusStyles[vendor.status] ?? 'bg-slate-100 text-slate-700'}>
                      {vendor.status.charAt(0).toUpperCase() + vendor.status.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleViewDetail(vendor)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDeleteClick(vendor)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Vendor details</DialogTitle>
          </DialogHeader>
          {isVendorRecord(selectedItem) && (
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Name</span>
                <span className="font-medium">{selectedItem.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Contact</span>
                <span>{selectedItem.contactPerson}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span>{selectedItem.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone</span>
                <span>{selectedItem.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tax ID</span>
                <span>{selectedItem.taxId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <Badge className={vendorStatusStyles[selectedItem.status]}>
                  {selectedItem.status.charAt(0).toUpperCase() + selectedItem.status.slice(1)}
                </Badge>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this vendor?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the selected vendor.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
