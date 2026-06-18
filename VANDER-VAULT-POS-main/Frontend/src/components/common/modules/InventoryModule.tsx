import React, { useEffect, useMemo, useState } from 'react';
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
import { Plus, Search, Download, Edit, Trash2 } from 'lucide-react';
import { getInventoryItems } from '@/services/posService';
import type { InventoryProductItem } from '@/types/inventory';

function categoryLabel(item: InventoryProductItem): string {
  if (typeof item.category === 'string') return item.category;
  return item.category?.name ?? '—';
}

const ITEMS_CAPACITY = 100;
const PAGE_SIZE = 7;

function formatPkr(n: number) {
  return `PKR ${n.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
}

function stockSufficient(item: InventoryProductItem) {
  return item.quantity >= item.reorderLevel;
}

export const InventoryModule: React.FC = () => {
  const [inventory, setInventory] = useState<InventoryProductItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [page, setPage] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<InventoryProductItem | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    sku: '',
    quantity: 0,
    price: 0,
    reorderLevel: 0,
  });

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const data = await getInventoryItems();
        if (!c) setInventory(data);
      } catch {
        if (!c) setInventory([]);
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const categoryOptions = useMemo(() => {
    const set = new Set(inventory.map((i) => categoryLabel(i)));
    return ['all', ...Array.from(set).sort()];
  }, [inventory]);

  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'all' || categoryLabel(item) === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [inventory, searchTerm, filterCategory]);

  const pageCount = Math.max(1, Math.ceil(filteredInventory.length / PAGE_SIZE));

  useEffect(() => {
    setPage((p) => Math.min(p, Math.max(0, pageCount - 1)));
  }, [pageCount]);

  const safePage = Math.min(page, pageCount - 1);
  const pagedRows = useMemo(() => {
    const start = safePage * PAGE_SIZE;
    return filteredInventory.slice(start, start + PAGE_SIZE);
  }, [filteredInventory, safePage]);

  const exportCsv = () => {
    const header = ['Product Name', 'SKU', 'Category', 'Price (PKR)', 'Stock', 'Status'];
    const rows = filteredInventory.map((i) => [
      i.name,
      i.sku,
      categoryLabel(i),
      String(i.price),
      String(i.quantity),
      'Active',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product-inventory.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleViewProduct = (product: InventoryProductItem) => {
    setSelectedProduct(product);
    setEditForm({
      name: product.name,
      category: categoryLabel(product),
      sku: product.sku,
      quantity: product.quantity,
      price: product.price,
      reorderLevel: product.reorderLevel,
    });
    setIsEditMode(false);
    setShowDetailDialog(true);
  };

  const handleEditClick = () => setIsEditMode(true);

  const handleSaveChanges = () => {
    setIsEditMode(false);
    setShowDetailDialog(false);
  };

  const handleDeleteFromRow = (product: InventoryProductItem) => {
    setSelectedProduct(product);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = () => {
    setShowDeleteDialog(false);
    setSelectedProduct(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {filteredInventory.length} / {ITEMS_CAPACITY} Items Used
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={exportCsv}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button className="bg-slate-900 text-white hover:bg-slate-800">
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Product</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4 py-4">
                <div>
                  <Label htmlFor="itemName">Product name</Label>
                  <Input id="itemName" placeholder="Enter name" className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="sku">SKU</Label>
                  <Input id="sku" placeholder="SKU-XXX" className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions
                        .filter((c) => c !== 'all')
                        .map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="price">Price (PKR)</Label>
                  <Input id="price" type="number" placeholder="0" className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="quantity">Initial stock</Label>
                  <Input id="quantity" type="number" placeholder="0" className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="reorder">Reorder level</Label>
                  <Input id="reorder" type="number" placeholder="0" className="mt-1" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline">Cancel</Button>
                <Button>Add Product</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-slate-200 p-4">
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(0);
              }}
              className="pl-10"
            />
          </div>
          <Select
            value={filterCategory}
            onValueChange={(v) => {
              setFilterCategory(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              {categoryOptions.map((c) => (
                <SelectItem key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-100">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Product Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="whitespace-nowrap">Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagedRows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-slate-100">
                        {item.image ? (
                          <img src={item.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-lg text-slate-400">📦</div>
                        )}
                      </div>
                      <span className="font-medium text-slate-900">{item.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600">{item.sku}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-normal">
                      {categoryLabel(item)}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium">{formatPkr(item.price)}</TableCell>
                  <TableCell>
                    <Badge
                      className={
                        stockSufficient(item)
                          ? 'bg-green-100 font-semibold text-green-800'
                          : 'bg-red-100 font-semibold text-red-800'
                      }
                    >
                      {item.quantity} Units
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-medium text-blue-600">Active</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" className="h-8" onClick={() => handleViewProduct(item)}>
                        <Edit className="mr-1 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleDeleteFromRow(item)}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            {filteredInventory.length === 0
              ? 'Showing 0 results'
              : `Showing ${safePage * PAGE_SIZE + 1}–${Math.min((safePage + 1) * PAGE_SIZE, filteredInventory.length)} of ${filteredInventory.length} results`}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={safePage <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Edit Product' : 'Product Details'}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {selectedProduct && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="editName">Product Name</Label>
                  <Input
                    id="editName"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    disabled={!isEditMode}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="editCategory">Category</Label>
                  <Select
                    value={editForm.category}
                    onValueChange={(value) => setEditForm({ ...editForm, category: value })}
                    disabled={!isEditMode}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions
                        .filter((c) => c !== 'all')
                        .map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="editSku">SKU</Label>
                  <Input
                    id="editSku"
                    value={editForm.sku}
                    onChange={(e) => setEditForm({ ...editForm, sku: e.target.value })}
                    disabled={!isEditMode}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="editQuantity">Stock</Label>
                  <Input
                    id="editQuantity"
                    type="number"
                    value={editForm.quantity}
                    onChange={(e) => setEditForm({ ...editForm, quantity: parseInt(e.target.value, 10) || 0 })}
                    disabled={!isEditMode}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="editPrice">Price (PKR)</Label>
                  <Input
                    id="editPrice"
                    type="number"
                    step="1"
                    value={editForm.price}
                    onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) || 0 })}
                    disabled={!isEditMode}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="editReorder">Reorder Level</Label>
                  <Input
                    id="editReorder"
                    type="number"
                    value={editForm.reorderLevel}
                    onChange={(e) => setEditForm({ ...editForm, reorderLevel: parseInt(e.target.value, 10) || 0 })}
                    disabled={!isEditMode}
                    className="mt-1"
                  />
                </div>
                <div className="col-span-2">
                  <Label>Listing status</Label>
                  <div className="mt-1 text-sm font-medium text-blue-600">Active</div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="flex justify-between sm:justify-between">
            <div>
              {!isEditMode && selectedProduct && (
                <Button
                  variant="destructive"
                  onClick={() => {
                    setShowDetailDialog(false);
                    setShowDeleteDialog(true);
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Product
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              {isEditMode ? (
                <>
                  <Button variant="outline" onClick={() => setIsEditMode(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveChanges}>Save Changes</Button>
                </>
              ) : (
                <>
                  <Button variant="outline" onClick={() => setShowDetailDialog(false)}>
                    Close
                  </Button>
                  <Button onClick={handleEditClick}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                </>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete &quot;{selectedProduct?.name}&quot; from your
              inventory.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No, Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">
              Yes, Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
