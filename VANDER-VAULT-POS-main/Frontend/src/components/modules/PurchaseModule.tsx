import React, { useEffect, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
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
import { Plus, Search, Filter, Edit, Trash2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import {
  createPurchaseOrder,
  createVendor,
  deletePurchaseOrder,
  deleteVendor,
  getPurchaseOrders,
  getVendors,
  PurchaseOrder,
  updatePurchaseOrder,
  updateVendor,
  Vendor,
} from '@/services/procurementService';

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

const defaultVendorForm: Omit<Vendor, 'id'> = {
  name: '',
  contact_person: '',
  email: '',
  phone: '',
  tax_id: '',
  address: '',
  status: 'active',
};

const defaultPOForm = {
  po_number: '',
  vendor: '',
  order_date: '',
  expected_delivery_date: '',
  items_count: 1,
  total_amount: 0,
  status: 'draft' as 'draft' | 'sent' | 'received',
};

interface PurchaseModuleProps {
  activeView: PurchaseActiveView;
}

export const PurchaseModule: React.FC<PurchaseModuleProps> = ({ activeView }) => {
  const [poSearch, setPoSearch] = useState('');
  const [vendorSearch, setVendorSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [showPOForm, setShowPOForm] = useState(false);
  const [showVendorForm, setShowVendorForm] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedItem, setSelectedItem] = useState<PurchaseOrder | Vendor | null>(null);
  const [editingPO, setEditingPO] = useState<PurchaseOrder | null>(null);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [poForm, setPOForm] = useState(defaultPOForm);
  const [vendorForm, setVendorForm] = useState(defaultVendorForm);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    setStatusFilter('all');
  }, [activeView]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [orders, vendorList] = await Promise.all([getPurchaseOrders(), getVendors()]);
      setPurchaseOrders(orders);
      setVendors(vendorList);
    } catch (error) {
      toast.error('Failed to load procurement data');
    } finally {
      setIsLoading(false);
    }
  };

  const filterPurchaseOrders = purchaseOrders.filter((po) => {
    const matchesSearch =
      po.po_number.toLowerCase().includes(poSearch.toLowerCase()) ||
      po.vendor_name.toLowerCase().includes(poSearch.toLowerCase());
    const matchesStatus = statusFilter === 'all' || po.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filterVendors = vendors.filter((vendor) => {
    const matchesSearch =
      vendor.name.toLowerCase().includes(vendorSearch.toLowerCase()) ||
      vendor.contact_person.toLowerCase().includes(vendorSearch.toLowerCase()) ||
      vendor.email.toLowerCase().includes(vendorSearch.toLowerCase());
    const matchesStatus = statusFilter === 'all' || vendor.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openNewPO = () => {
    setEditingPO(null);
    setPOForm(defaultPOForm);
    setShowPOForm(true);
  };

  const openEditPO = (po: PurchaseOrder) => {
    setEditingPO(po);
    setPOForm({
      po_number: po.po_number,
      vendor: String(po.vendor),
      order_date: po.order_date,
      expected_delivery_date: po.expected_delivery_date,
      items_count: po.items_count,
      total_amount: po.total_amount,
      status: po.status,
    });
    setShowPOForm(true);
  };

  const openNewVendor = () => {
    setEditingVendor(null);
    setVendorForm(defaultVendorForm);
    setShowVendorForm(true);
  };

  const openEditVendor = (vendor: Vendor) => {
    setEditingVendor(vendor);
    setVendorForm({
      name: vendor.name,
      contact_person: vendor.contact_person,
      email: vendor.email,
      phone: vendor.phone,
      tax_id: vendor.tax_id,
      address: vendor.address,
      status: vendor.status,
    });
    setShowVendorForm(true);
  };

  const handleViewDetail = (item: PurchaseOrder | Vendor) => {
    setSelectedItem(item);
    setShowDetailDialog(true);
  };

  const handleDeleteClick = (item: PurchaseOrder | Vendor) => {
    setSelectedItem(item);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedItem) return;
    try {
      if ('po_number' in selectedItem) {
        await deletePurchaseOrder(selectedItem.id);
        setPurchaseOrders((prev) => prev.filter((po) => po.id !== selectedItem.id));
      } else {
        await deleteVendor(selectedItem.id);
        setVendors((prev) => prev.filter((vendor) => vendor.id !== selectedItem.id));
      }
      toast.success('Deleted successfully');
    } catch (error) {
      toast.error('Delete failed');
    } finally {
      setSelectedItem(null);
      setShowDeleteDialog(false);
    }
  };

  const handleSavePO = async () => {
    if (!poForm.po_number || !poForm.vendor || !poForm.order_date) {
      toast.error('PO Number, Vendor, and Order Date are required');
      return;
    }
    const payload = {
      ...poForm,
      vendor: Number(poForm.vendor),
      items_count: Number(poForm.items_count),
      total_amount: Number(poForm.total_amount),
    };

    try {
      if (editingPO) {
        const updated = await updatePurchaseOrder(editingPO.id, payload);
        setPurchaseOrders((prev) => prev.map((po) => (po.id === updated.id ? updated : po)));
        toast.success('Purchase order updated');
      } else {
        await createPurchaseOrder(payload);
        toast.success('Purchase order created');
        await fetchData();
      }
      setShowPOForm(false);
      setEditingPO(null);
    } catch (error) {
      toast.error('Failed to save purchase order.Please Use Another PO Number');
    }
  };

  const handleSaveVendor = async () => {
    if (!vendorForm.name) {
      toast.error('Vendor name is required');
      return;
    }

    try {
      if (editingVendor) {
        const updated = await updateVendor(editingVendor.id, vendorForm);
        setVendors((prev) => prev.map((vendor) => (vendor.id === updated.id ? updated : vendor)));
        toast.success('Vendor updated');
      } else {
        await createVendor(vendorForm);
        toast.success('Vendor added');
        await fetchData();
      }
      setShowVendorForm(false);
      setEditingVendor(null);
    } catch (error) {
      toast.error('Failed to save vendor');
    }
  };

  const handleUpdatePOStatus = async (status: 'draft' | 'sent' | 'received') => {
    if (!selectedItem || !('po_number' in selectedItem)) return;
    try {
      const updated = await updatePurchaseOrder(selectedItem.id, { status });
      setPurchaseOrders((prev) => prev.map((po) => (po.id === updated.id ? updated : po)));
      setSelectedItem(updated);
      toast.success('PO status updated');
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const vendorOptions = vendors.filter((v) => v.status === 'active');

  if (activeView === 'purchase-orders') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
          <Button className="bg-slate-900 text-white hover:bg-slate-800" onClick={openNewPO}>
            <Plus className="mr-2 h-4 w-4" />
            Create PO
          </Button>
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
                {filterPurchaseOrders.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell className="font-medium">{po.po_number}</TableCell>
                    <TableCell>{po.vendor_name}</TableCell>
                    <TableCell className="whitespace-nowrap text-slate-600">{po.order_date}</TableCell>
                    <TableCell className="whitespace-nowrap text-slate-600">{po.expected_delivery_date}</TableCell>
                    <TableCell className="text-center">{po.items_count}</TableCell>
                    <TableCell className="font-medium">{formatPkr(po.total_amount)}</TableCell>
                    <TableCell>
                      <Badge className={poStatusStyles[po.status] ?? 'bg-slate-100 text-slate-600'}>
                        {poStatusLabel[po.status] ?? po.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleViewDetail(po)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditPO(po)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDeleteClick(po)}>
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

        <Dialog open={showPOForm} onOpenChange={setShowPOForm}>
          <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPO ? 'Edit Purchase Order' : 'Create Purchase Order'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="poNumber">PO Number</Label>
                  <Input
                    id="poNumber"
                    placeholder="Purchase Order Number"
                    className="mt-1"
                    value={poForm.po_number}
                    onChange={(e) => setPOForm((prev) => ({ ...prev, po_number: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="vendor">Vendor</Label>
                  <Select
                    value={poForm.vendor}
                    onValueChange={(value) => setPOForm((prev) => ({ ...prev, vendor: value }))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select vendor" />
                    </SelectTrigger>
                    <SelectContent>
                      {vendorOptions.map((vendor) => (
                        <SelectItem key={vendor.id} value={String(vendor.id)}>
                          {vendor.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="orderDate">Order Date</Label>
                  <Input
                    id="orderDate"
                    type="date"
                    className="mt-1"
                    value={poForm.order_date}
                    onChange={(e) => setPOForm((prev) => ({ ...prev, order_date: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="expectedDate">Expected Delivery Date</Label>
                  <Input
                    id="expectedDate"
                    type="date"
                    className="mt-1"
                    value={poForm.expected_delivery_date}
                    onChange={(e) => setPOForm((prev) => ({ ...prev, expected_delivery_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="itemsCount">Items Count</Label>
                  <Input
                    id="itemsCount"
                    type="number"
                    min={0}
                    className="mt-1"
                    value={poForm.items_count}
                    onChange={(e) => setPOForm((prev) => ({ ...prev, items_count: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <Label htmlFor="totalAmount">Total Amount</Label>
                  <Input
                    id="totalAmount"
                    type="number"
                    step="0.01"
                    className="mt-1"
                    value={poForm.total_amount}
                    onChange={(e) => setPOForm((prev) => ({ ...prev, total_amount: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={poForm.status}
                    onValueChange={(value) => setPOForm((prev) => ({ ...prev, status: value as 'draft' | 'sent' | 'received' }))}
                  >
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
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPOForm(false)}>
                Cancel
              </Button>
              <Button onClick={handleSavePO}>{editingPO ? 'Save Changes' : 'Save Purchase Order'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Purchase order details</DialogTitle>
            </DialogHeader>
            {selectedItem && 'po_number' in selectedItem && (
              <div className="grid gap-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500">PO Number</span>
                    <p className="font-medium">{selectedItem.po_number}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Vendor</span>
                    <p className="font-medium">{selectedItem.vendor_name}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500">Order Date</span>
                    <p>{selectedItem.order_date}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Expected Delivery</span>
                    <p>{selectedItem.expected_delivery_date}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500">Items</span>
                    <p>{selectedItem.items_count}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total</span>
                    <p className="font-semibold">{formatPkr(selectedItem.total_amount)}</p>
                  </div>
                </div>
                <div>
                  <Label htmlFor="detailStatus">Status</Label>
                  <Select
                    value={selectedItem.status}
                    onValueChange={(value) => handleUpdatePOStatus(value as 'draft' | 'sent' | 'received')}
                  >
                    <SelectTrigger className="mt-1 w-full">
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
                This action cannot be undone. This will permanently delete the selected purchase order.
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
        <Button className="bg-slate-900 text-white hover:bg-slate-800" onClick={openNewVendor}>
          <Plus className="mr-2 h-4 w-4" />
          Add Vendor
        </Button>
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
              <SelectItem value="cancelled">Cancelled</SelectItem>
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
              {filterVendors.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell className="font-medium">{vendor.name}</TableCell>
                  <TableCell>{vendor.contact_person}</TableCell>
                  <TableCell>{vendor.email}</TableCell>
                  <TableCell>{vendor.phone}</TableCell>
                  <TableCell>{vendor.tax_id}</TableCell>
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
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditVendor(vendor)}>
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

      <Dialog open={showVendorForm} onOpenChange={setShowVendorForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingVendor ? 'Edit Vendor' : 'Add New Vendor'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div>
              <Label htmlFor="vendorName">Vendor Name</Label>
              <Input
                id="vendorName"
                placeholder="Enter vendor name"
                className="mt-1"
                value={vendorForm.name}
                onChange={(e) => setVendorForm((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="contactPerson">Contact Person</Label>
              <Input
                id="contactPerson"
                placeholder="Enter contact person"
                className="mt-1"
                value={vendorForm.contact_person}
                onChange={(e) => setVendorForm((prev) => ({ ...prev, contact_person: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="email@vendor.com"
                className="mt-1"
                value={vendorForm.email}
                onChange={(e) => setVendorForm((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="+1234567890"
                className="mt-1"
                value={vendorForm.phone}
                onChange={(e) => setVendorForm((prev) => ({ ...prev, phone: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="taxId">Tax ID</Label>
              <Input
                id="taxId"
                placeholder="TAX-XXX-XXX"
                className="mt-1"
                value={vendorForm.tax_id}
                onChange={(e) => setVendorForm((prev) => ({ ...prev, tax_id: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="vendorStatus">Status</Label>
              <Select
                value={vendorForm.status}
                onValueChange={(value) => setVendorForm((prev) => ({ ...prev, status: value as Vendor['status'] }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                placeholder="Enter full address"
                className="mt-1"
                value={vendorForm.address}
                onChange={(e) => setVendorForm((prev) => ({ ...prev, address: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowVendorForm(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveVendor}>{editingVendor ? 'Save Changes' : 'Add Vendor'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Vendor details</DialogTitle>
          </DialogHeader>
          {selectedItem && !('po_number' in selectedItem) && (
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Name</span>
                <span className="font-medium">{selectedItem.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Contact</span>
                <span>{selectedItem.contact_person}</span>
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
                <span>{selectedItem.tax_id}</span>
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
