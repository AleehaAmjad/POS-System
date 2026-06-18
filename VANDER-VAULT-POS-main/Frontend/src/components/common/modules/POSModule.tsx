import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Wallet,
  Barcode,
  Download,
  ShoppingCart,
  Check,
  Pause,
} from 'lucide-react';
import type { InventoryProductItem } from '@/types/inventory';
import { getInventoryItems, getSaleTransactions, getHeldOrders, completeSale as submitSale, holdOrder as saveHoldOrder, SaleTransaction, HeldOrder } from '@/services/posService';
import { toast } from 'sonner';
import { cn } from '@/components/ui/utils';

export type POSActiveView = 'pos' | 'sale-history' | 'hold-orders';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

const TAX_RATE = 0.17;
const CATEGORY_CHIPS = ['all', 'Electronics', 'Accessories', 'Groceries'] as const;

function formatPkr(n: number) {
  const fractional = Math.abs(n % 1) > 1e-9;
  return `PKR ${n.toLocaleString('en-PK', {
    minimumFractionDigits: fractional ? 2 : 0,
    maximumFractionDigits: fractional ? 2 : 0,
  })}`;
}

interface POSModuleProps {
  activeView: POSActiveView;
}

export const POSModule: React.FC<POSModuleProps> = ({ activeView }) => {
  const [products, setProducts] = useState<InventoryProductItem[]>([]);
  const [transactions, setTransactions] = useState<SaleTransaction[]>([]);
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showHoldDialog, setShowHoldDialog] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card' | 'Wallet' | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [items, sales, held] = await Promise.all([
          getInventoryItems(),
          getSaleTransactions(),
          getHeldOrders(),
        ]);
        setProducts(items);
        setTransactions(sales);
        setHeldOrders(held);
      } catch (err) {
        setError('Unable to load point of sale data.');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const addToCart = (item: InventoryProductItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { id: item.id, name: item.name, price: item.price, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) => {
      const next: CartItem[] = [];
      for (const item of prev) {
        if (item.id !== id) {
          next.push(item);
          continue;
        }
        const newQuantity = item.quantity + delta;
        if (newQuantity > 0) next.push({ ...item, quantity: newQuantity });
      }
      return next;
    });
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const holdOrder = async () => {
    if (cart.length === 0) return;
    const sub = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const taxAmt = sub * TAX_RATE;
    const newHeldOrder: HeldOrder = {
      id: `HOLD-${String(heldOrders.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().split('T')[0],
      customer: 'Walk-in',
      items: cart.length,
      total: sub + taxAmt,
      createdBy: 'Current User',
    };
    try {
      const savedOrder = await saveHoldOrder(newHeldOrder);
      setHeldOrders((prev) => [...prev, savedOrder]);
      setCart([]);
      setPaymentMethod(null);
      setShowHoldDialog(false);
      toast.success('Sale held successfully');
    } catch (err) {
      toast.error('Unable to hold order. Please try again.');
    }
  };

  const openReceiptWindow = (saleId: string | number) => {
    const url = `/api/sales/transactions/${saleId}/receipt/`;
    const receiptWindow = window.open('', '_blank');
    if (!receiptWindow) {
      toast.error('Popup blocked. Allow popups to print the receipt.');
      return;
    }
    receiptWindow.location.href = url;
  };

  const completeSale = async () => {
    if (cart.length === 0) return;
    if (!paymentMethod) {
      toast.message('Select a payment method');
      return;
    }

    try {
      const sale = await submitSale(cart, paymentMethod);
      setProducts((prev) =>
        prev.map((product) => {
          const cartItem = cart.find((item) => item.id === product.id);
          if (!cartItem) return product;
          return { ...product, quantity: Math.max(product.quantity - cartItem.quantity, 0) };
        }),
      );
      setCart([]);
      setPaymentMethod(null);
      toast.success(`Sale completed (${paymentMethod})`);
      openReceiptWindow(sale.id);
    } catch (err) {
      toast.error('Unable to complete sale. Please try again.');
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  const filteredProducts = products.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.barcode.includes(searchTerm);
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center text-slate-600">
        Loading POS data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center text-red-600">
        {error}
      </div>
    );
  }

  if (activeView === 'sale-history') {
    return (
      <div className="h-full min-h-0 overflow-y-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Review past transactions and payment details.</p>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>

        <Card className="p-4 border-slate-200">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input placeholder="Search by Sale ID or Customer..." className="w-full" />
            </div>
            <Select defaultValue="all">
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
              </SelectContent>
            </Select>
            <Input type="date" className="w-40" />
            <Input type="date" className="w-40" />
          </div>
        </Card>

        <Card className="border-slate-200 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale ID</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((txn) => (
                <TableRow key={txn.id}>
                  <TableCell className="font-medium">{txn.id}</TableCell>
                  <TableCell>{txn.date}</TableCell>
                  <TableCell>{txn.customer}</TableCell>
                  <TableCell>{txn.items}</TableCell>
                  <TableCell>{formatPkr(txn.amount)}</TableCell>
                  <TableCell>{txn.paymentMethod}</TableCell>
                  <TableCell>
                    <Badge
                      className={
                        txn.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : txn.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                      }
                    >
                      {txn.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`/api/sales/transactions/${txn.id}/receipt/`, '_blank')}
                      >
                        Receipt
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    );
  }

  if (activeView === 'hold-orders') {
    return (
      <div className="h-full min-h-0 overflow-y-auto space-y-6">
        <p className="text-sm text-slate-600">Resume or remove orders saved from the register.</p>

        <Card className="border-slate-200 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hold ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {heldOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{order.date}</TableCell>
                  <TableCell>{order.customer}</TableCell>
                  <TableCell>{order.items}</TableCell>
                  <TableCell>{formatPkr(order.total)}</TableCell>
                  <TableCell>{order.createdBy}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        Resume
                      </Button>
                      <Button variant="ghost" size="sm" className="text-red-600">
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    );
  }

  /* Point of Sale — center catalog + right cart */
  return (
    <div className="flex h-full min-h-0 gap-4 lg:gap-5">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
        <div className="relative flex gap-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Scan barcode or search by name/SKU"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-11 flex-1 pl-10"
          />
          <Button variant="outline" size="icon" className="h-11 w-11 shrink-0" title="Scan Barcode">
            <Barcode className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORY_CHIPS.map((cat) => {
            const value = cat === 'all' ? 'all' : cat;
            const selected = categoryFilter === value;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(value)}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                )}
              >
                {cat === 'all' ? 'All' : cat}
              </button>
            );
          })}
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto pb-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <Card
              key={product.id}
              className="flex cursor-pointer flex-col border-slate-200 p-3 shadow-sm transition-shadow hover:shadow-md"
              onClick={() => addToCart(product)}
            >
              <div className="mb-2 aspect-square overflow-hidden rounded-lg bg-slate-100">
                {product.image ? (
                  <img src={product.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-full items-center justify-center text-4xl text-slate-400">📦</div>
                )}
              </div>
              <h4 className="line-clamp-2 text-sm font-semibold text-slate-900">{product.name}</h4>
              <p className="mt-0.5 text-xs text-slate-500">SKU: {product.sku}</p>
              <p className="mt-2 text-base font-bold text-blue-600">{formatPkr(product.price)}</p>
            </Card>
          ))}
        </div>
      </section>

      <aside className="flex w-full shrink-0 flex-col border-l border-slate-200 pl-4 lg:w-[340px] lg:pl-5">
        <Card className="flex h-full min-h-0 flex-col border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <h3 className="text-lg font-semibold text-slate-900">Current Order</h3>
            <p className="text-sm text-slate-500">
              {cart.reduce((n, i) => n + i.quantity, 0)} Items
            </p>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center text-slate-400">
                <ShoppingCart className="mb-3 h-12 w-12 opacity-40" />
                <p className="font-medium">Cart is empty</p>
                <p className="mt-1 text-sm">Select products to start a sale</p>
              </div>
            ) : (
              cart.map((item) => {
                const line = item.price * item.quantity;
                return (
                  <div key={item.id} className="rounded-lg border border-slate-100 bg-slate-50/80 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500">{formatPkr(item.price)} each</p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0 text-red-600"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.id, -1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.id, 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <span className="text-sm font-semibold text-slate-800">{formatPkr(line)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-3 border-t border-slate-100 p-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatPkr(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax (GST 17%)</span>
                <span>{formatPkr(tax)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold text-blue-600">
                <span>Total</span>
                <span>{formatPkr(total)}</span>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Payment</p>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(paymentMethod === 'Cash' && 'border-blue-600 bg-blue-50 text-blue-800')}
                  onClick={() => setPaymentMethod('Cash')}
                >
                  <Banknote className="mr-1 h-4 w-4" />
                  Cash
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(paymentMethod === 'Card' && 'border-blue-600 bg-blue-50 text-blue-800')}
                  onClick={() => setPaymentMethod('Card')}
                >
                  <CreditCard className="mr-1 h-4 w-4" />
                  Card
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(paymentMethod === 'Wallet' && 'border-blue-600 bg-blue-50 text-blue-800')}
                  onClick={() => setPaymentMethod('Wallet')}
                >
                  <Wallet className="mr-1 h-4 w-4" />
                  Wallet
                </Button>
              </div>
            </div>

            <Button
              className="h-11 w-full bg-slate-900 text-white hover:bg-slate-800"
              disabled={cart.length === 0}
              onClick={completeSale}
            >
              <Check className="mr-2 h-4 w-4" />
              Complete Sale
            </Button>
            <Button
              variant="secondary"
              className="h-11 w-full"
              disabled={cart.length === 0}
              onClick={() => setShowHoldDialog(true)}
            >
              <Pause className="mr-2 h-4 w-4" />
              Hold Sale
            </Button>
          </div>
        </Card>
      </aside>

      <Dialog open={showHoldDialog} onOpenChange={setShowHoldDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hold Sale</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-slate-600">
              Save this order to Hold Orders so you can resume it later from the sidebar.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowHoldDialog(false)}>
                Cancel
              </Button>
              <Button onClick={holdOrder}>Confirm</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
