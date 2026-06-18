import React, { useEffect, useMemo, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Plus, Search, Download, Edit, Trash2, Loader2, Barcode } from 'lucide-react';
import {
  getInventoryItems,
  addProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  createCategory,
  type CategoryRow,
} from '@/services/posService';
import { BarcodeScannerDialog } from './BarCodeScanner';
import { toast } from 'sonner';
import { isAxiosError } from 'axios';

function formatApiError(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) return fallback;
  const d = error.response?.data;
  if (typeof d === 'string' && d.trim()) return d;
  if (d && typeof d === 'object') {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(d as Record<string, unknown>)) {
      if (Array.isArray(v)) parts.push(`${k}: ${v.join(', ')}`);
      else if (v != null) parts.push(`${k}: ${String(v)}`);
    }
    if (parts.length) return parts.join('; ');
  }
  if (error.response?.status) return `${fallback} (HTTP ${error.response.status})`;
  return fallback;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  reorder_level: number;
  price: number;
  category: any;
  barcode?: string;
  image?: string | null;
  image_url?: string | null;
}

const ITEMS_CAPACITY = 100;
const PAGE_SIZE = 7;

function formatPkr(n: number) {
  return `PKR ${Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
}

function stockSufficient(item: Product) {
  return item.quantity >= item.reorder_level;
}

export const InventoryModule: React.FC = () => {
  const [inventory, setInventory] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [page, setPage] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showAddCategoryDialog, setShowAddCategoryDialog] = useState(false);
  const [showAddBarcodeScanner, setShowAddBarcodeScanner] = useState(false);
  const [showEditBarcodeScanner, setShowEditBarcodeScanner] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  
  const [addForm, setAddForm] = useState({
    name: '',
    category: 'none',
    sku: '',
    quantity: 0,
    price: 0,
    reorder_level: 10,
  });

  const [editForm, setEditForm] = useState({
    name: '',
    category: 'none',
    sku: '',
    quantity: 0,
    price: 0,
    reorder_level: 0,
  });

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [items, cats] = await Promise.all([getInventoryItems(), getCategories()]);
      setInventory(items as any);
      setCategories(cats);
    } catch (error) {
      toast.error(formatApiError(error, 'Failed to fetch data'));
    } finally {
      setIsLoading(false);
    }
  };
  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error('Category name cannot be empty');
      return;
    }

    try {
      const created = await createCategory(newCategoryName.trim());
      toast.success('Category added successfully');
      setNewCategoryName('');
      setShowAddCategoryDialog(false);
      if (created?.id != null) {
        setAddForm((prev) => ({ ...prev, category: String(created.id) }));
      }
      setFilterCategory('all');
      setSearchTerm('');
      setPage(0);
      await fetchData();
      window.dispatchEvent(new Event('inventory-updated'));
    } catch (error) {
      toast.error(formatApiError(error, 'Failed to create category'));
    }
  };

  const handleAddFormBarcodeScan = (code: string) => {
    setShowAddBarcodeScanner(false);
    setAddForm((prev) => ({ ...prev, sku: code }));
    toast.success(`SKU set to: ${code}`);
  };

  const handleEditFormBarcodeScan = (code: string) => {
    setShowEditBarcodeScanner(false);
    setEditForm((prev) => ({ ...prev, sku: code }));
    toast.success(`SKU set to: ${code}`);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const categoryOptions = useMemo(() => {
    const names = categories
      .filter((c) => c != null && typeof c.name === 'string')
      .map((c) => c.name);
    return ['all', ...Array.from(new Set(names)).sort()];
  }, [categories]);

  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const matchesSearch =
        String(item.name).toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(item.sku).toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'all' ||
        (item.category && (typeof item.category === 'object' ? item.category?.name : item.category) === filterCategory);
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, filterCategory, inventory]);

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
      i.name || '',
      i.sku || '',
      typeof i.category === 'object' ? i.category?.name || 'Uncategorized' : i.category || 'Uncategorized',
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

  const handleViewProduct = (product: Product) => {
    setSelectedProduct(product);
    setEditForm({
      name: product.name,
      category:
        product.category && typeof product.category === 'object' && product.category.id != null
          ? String(product.category.id)
          : product.category != null && product.category !== ''
            ? String(product.category)
            : 'none',
      sku: product.sku,
      quantity: product.quantity,
      price: product.price,
      reorder_level: product.reorder_level,
    });
    setIsEditMode(false);
    setShowDetailDialog(true);
  };

  const handleEditClick = () => setIsEditMode(true);

  const handleAddProduct = async () => {
    try {
      const categoryId =
        addForm.category === 'none' || addForm.category === '' ? null : Number(addForm.category);
      const payload = {
        name: addForm.name,
        sku: addForm.sku,
        quantity: addForm.quantity,
        price: addForm.price,
        reorder_level: addForm.reorder_level,
        category: categoryId != null && Number.isFinite(categoryId) ? categoryId : null,
      };
      await addProduct(payload);
      toast.success('Product added successfully');
      setShowAddDialog(false);
      setAddForm({ name: '', category: 'none', sku: '', quantity: 0, price: 0, reorder_level: 10 });
      setFilterCategory('all');
      setSearchTerm('');
      setPage(0);
      await fetchData();
      window.dispatchEvent(new Event('inventory-updated'));
    } catch (error) {
      toast.error(formatApiError(error, 'Failed to add product'));
    }
  };

  const handleSaveChanges = async () => {
    if (!selectedProduct) return;
    try {
      const categoryId =
        editForm.category === 'none' || editForm.category === '' ? null : Number(editForm.category);
      const payload = {
        name: editForm.name,
        sku: editForm.sku,
        quantity: editForm.quantity,
        price: editForm.price,
        reorder_level: editForm.reorder_level,
        category: categoryId != null && Number.isFinite(categoryId) ? categoryId : null,
      };
      await updateProduct(selectedProduct.id, payload);
      toast.success('Product updated successfully');
      setIsEditMode(false);
      setShowDetailDialog(false);
      fetchData();
    } catch (error) {
      toast.error(formatApiError(error, 'Failed to update product'));
    } finally {
      window.dispatchEvent(new Event('inventory-updated'));
    }
  };

  const handleDeleteFromRow = (product: Product) => {
    setSelectedProduct(product);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedProduct) return;
    try {
      await deleteProduct(selectedProduct.id);
      toast.success('Product deleted successfully');
      setShowDeleteDialog(false);
      setSelectedProduct(null);
      fetchData();
    } catch (error) {
      toast.error(formatApiError(error, 'Failed to delete product'));
    } finally {
      window.dispatchEvent(new Event('inventory-updated'));
    }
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
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="bg-slate-900 text-white hover:bg-slate-800">
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Product</DialogTitle>
                <DialogDescription>Fill in the details to add a new product to inventory.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4 py-4">
                <div>
                  <Label htmlFor="itemName">Product name</Label>
                  <Input 
                    id="itemName" 
                    placeholder="Enter name" 
                    className="mt-1" 
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sku">SKU</Label>
                    <button
                      type="button"
                      className="text-sm font-medium text-blue-600 hover:text-blue-700"
                      onClick={() => setShowAddBarcodeScanner(true)}
                    >
                      <Barcode className="inline-block h-4 w-4 mr-1" />
                      Scan
                    </button>
                  </div>
                  <Input 
                    id="sku" 
                    placeholder="SKU-XXX or scan barcode" 
                    className="mt-1" 
                    value={addForm.sku}
                    onChange={(e) => setAddForm({ ...addForm, sku: e.target.value })}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="category">Category</Label>
                    <button
                      type="button"
                      className="text-sm font-medium text-blue-600 hover:text-blue-700"
                      onClick={() => setShowAddCategoryDialog(true)}
                    >
                      + Add category
                    </button>
                  </div>
                  <Select
                    value={addForm.category}
                    onValueChange={(v) => setAddForm({ ...addForm, category: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Uncategorized</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={String(c.id)} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="price">Price (PKR)</Label>
                  <Input 
                    id="price" 
                    type="number" 
                    placeholder="0" 
                    className="mt-1" 
                    value={addForm.price}
                    onChange={(e) => setAddForm({ ...addForm, price: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <Label htmlFor="quantity">Initial stock</Label>
                  <Input 
                    id="quantity" 
                    type="number" 
                    placeholder="0" 
                    className="mt-1" 
                    value={addForm.quantity}
                    onChange={(e) => setAddForm({ ...addForm, quantity: parseInt(e.target.value, 10) || 0 })}
                  />
                </div>
                <div>
                  <Label htmlFor="reorder">Reorder level</Label>
                  <Input 
                    id="reorder" 
                    type="number" 
                    placeholder="0" 
                    className="mt-1" 
                    value={addForm.reorder_level}
                    onChange={(e) => setAddForm({ ...addForm, reorder_level: parseInt(e.target.value, 10) || 0 })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                <Button onClick={handleAddProduct}>Add Product</Button>
              </div>
            </DialogContent>
          </Dialog>
          <BarcodeScannerDialog
            open={showAddBarcodeScanner}
            onClose={() => setShowAddBarcodeScanner(false)}
            onDetected={handleAddFormBarcodeScan}
          />
          <Dialog open={showAddCategoryDialog} onOpenChange={setShowAddCategoryDialog}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add Category</DialogTitle>
                <DialogDescription>Create a new product category.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <Label htmlFor="newCategory">Category name</Label>
                  <Input
                    id="newCategory"
                    placeholder="Enter category name"
                    className="mt-1"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowAddCategoryDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateCategory}>Create Category</Button>
              </DialogFooter>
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
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-slate-400" />
                    <p className="mt-2 text-sm text-slate-500">Loading inventory...</p>
                  </TableCell>
                </TableRow>
              ) : pagedRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-slate-500">
                    No products found
                  </TableCell>
                </TableRow>
              ) : (
                pagedRows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-slate-100">
                        {(item as Product).image_url || (item as Product).image ? (
                          <img
                            src={String((item as Product).image_url || (item as Product).image)}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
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
                      {typeof item.category === 'object' ? item.category?.name || 'Uncategorized' : item.category || 'Uncategorized'}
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
                ))
              )}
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
            <DialogDescription>
              {isEditMode ? 'Update the product information below.' : 'View full details for this product.'}
            </DialogDescription>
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
                      <SelectItem value="none">Uncategorized</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={String(c.id)} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="editSku">SKU</Label>
                    {isEditMode && (
                      <button
                        type="button"
                        className="text-sm font-medium text-blue-600 hover:text-blue-700"
                        onClick={() => setShowEditBarcodeScanner(true)}
                      >
                        <Barcode className="inline-block h-4 w-4 mr-1" />
                        Scan
                      </button>
                    )}
                  </div>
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
                    value={editForm.reorder_level}
                    onChange={(e) => setEditForm({ ...editForm, reorder_level: parseInt(e.target.value, 10) || 0 })}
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

      <BarcodeScannerDialog
        open={showEditBarcodeScanner}
        onClose={() => setShowEditBarcodeScanner(false)}
        onDetected={handleEditFormBarcodeScan}
      />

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
