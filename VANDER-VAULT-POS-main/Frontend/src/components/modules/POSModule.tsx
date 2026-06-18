import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Separator } from '@/app/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import {
  Search, Plus, Minus, Trash2, Download,
  ShoppingCart, Check, Pause, Loader2, Barcode,
} from 'lucide-react';
import {
  getInventoryItems, getSaleTransactions, getHeldOrders,
  completeSale as completeSaleApi, holdOrder as holdOrderApi,
  getCategories, deleteHeldOrder, scanProductByBarcode,
  type SaleTransaction,
} from '@/services/posService';
import { BarcodeScannerDialog } from './BarCodeScanner';
import { toast } from 'sonner';
import { cn } from '@/app/components/ui/utils';

export type POSActiveView = 'pos' | 'sale-history' | 'hold-orders';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  product: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  image_url?: string;
  category: any;
  barcode?: string;
  quantity: number;
}

const TAX_RATE = 0.18;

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
  const navigate = useNavigate();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [inventory, setInventory] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<SaleTransaction[]>([]);
  const [heldOrders, setHeldOrders] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showHoldDialog, setShowHoldDialog] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);
  const paymentMethod = 'Cash';
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState<'all' | 'completed' | 'pending' | 'refunded'>('completed');
  const [showReceiptDialog, setShowReceiptDialog] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<SaleTransaction | null>(null);
  const [historyDetailTxn, setHistoryDetailTxn] = useState<SaleTransaction | null>(null);
  const [resumedHeldOrderId, setResumedHeldOrderId] = useState<number | null>(null);

  const loadRegister = useCallback(async () => {
    try {
      setIsLoading(true);
      const [items, txns, holds, cats] = await Promise.all([
        getInventoryItems(), getSaleTransactions(), getHeldOrders(), getCategories(),
      ]);
      setInventory(items as any);
      setTransactions(txns);
      setHeldOrders(holds);
      setCategories(cats);
    } catch {
      toast.error('Failed to fetch register data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshHeldOrdersList = useCallback(async () => {
    try {
      const holds = await getHeldOrders();
      setHeldOrders(holds);
    } catch {
      toast.error('Failed to refresh held orders');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadForView = async () => {
      if (activeView === 'pos') { await loadRegister(); return; }
      setIsLoading(true);
      try {
        if (activeView === 'sale-history') {
          const txns = await getSaleTransactions();
          if (!cancelled) setTransactions(txns);
        } else {
          const holds = await getHeldOrders();
          if (!cancelled) setHeldOrders(holds);
        }
      } catch {
        if (!cancelled) toast.error(activeView === 'sale-history' ? 'Failed to load sale history' : 'Failed to load held orders');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void loadForView();
    const onInventoryUpdated = () => { if (activeView === 'pos') void loadRegister(); };
    window.addEventListener('inventory-updated', onInventoryUpdated);
    return () => { cancelled = true; window.removeEventListener('inventory-updated', onInventoryUpdated); };
  }, [activeView, loadRegister]);

  const categoryOptions = useMemo(() => [
    'all',
    ...categories
      .filter((c): c is { name: string } => c != null && typeof c.name === 'string')
      .map((c) => c.name),
  ], [categories]);

  const addToCart = (item: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) return prev.map((i) => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { id: item.id, name: item.name, price: item.price, quantity: 1, product: item.id }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) => {
      const next: CartItem[] = [];
      for (const item of prev) {
        if (item.id !== id) { next.push(item); continue; }
        const newQuantity = item.quantity + delta;
        if (newQuantity > 0) next.push({ ...item, quantity: newQuantity });
      }
      return next;
    });
  };

  const removeFromCart = (id: string) => setCart((prev) => prev.filter((item) => item.id !== id));

  const handleBarcodeScan = async (code: string) => {
    setShowScanner(false);
    setScanLoading(true);
    try {
      const product = await scanProductByBarcode(code);
      if (!product) { toast.error(`No product found for: ${code}`); return; }
      addToCart(product as Product);
      toast.success(`Added "${product.name}" to cart`);
    } catch {
      toast.error('Scan failed. Try searching manually.');
    } finally {
      setScanLoading(false);
    }
  };

  const holdOrder = async () => {
    if (!cart.length) return;
    try {
      const sub = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      await holdOrderApi({
        customer_name: 'Walk-in',
        total_amount: sub + sub * TAX_RATE,
        items_json: cart.map((i) => ({ product: i.product, id: i.id, name: i.name, price: i.price, quantity: i.quantity })),
      });
      setCart([]); setResumedHeldOrderId(null); setShowHoldDialog(false);
      toast.success('Sale held successfully');
      loadRegister();
    } catch { toast.error('Failed to hold sale'); }
  };

  const completeSale = async () => {
    if (!cart.length) return;
    try {
      const sub = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const taxAmt = sub * TAX_RATE;
      const response = (await completeSaleApi(
        cart.map((i) => ({ product: i.id, quantity: i.quantity, price_at_sale: i.price })),
        paymentMethod, 'Walk-in', sub, taxAmt, resumedHeldOrderId,
      )) as SaleTransaction;
      setLastReceipt(response); setShowReceiptDialog(true);
      setCart([]); setResumedHeldOrderId(null);
      toast.success(`Sale completed (${paymentMethod})`);
      loadRegister();
    } catch (error: unknown) {
      const data = error && typeof error === 'object' && 'response' in error
        && (error as { response?: { data?: unknown } }).response?.data;
      let msg = 'Failed to complete sale. Please try again.';
      if (typeof data === 'string') msg = data.trim().startsWith('<') ? 'Server error. Please try again.' : data;
      else if (data && typeof data === 'object' && 'detail' in data) msg = String((data as { detail: unknown }).detail);
      else if (data && typeof data === 'object') {
        const parts: string[] = [];
        for (const [k, v] of Object.entries(data as Record<string, unknown>))
          parts.push(Array.isArray(v) ? `${k}: ${v.map(String).join(', ')}` : `${k}: ${String(v)}`);
        if (parts.length) msg = parts.join(' · ');
      }
      toast.error(msg);
    }
  };

  const filteredTransactions = useMemo(() => transactions.filter((txn) => {
    const matchesSearch = historySearch === '' ||
      String(txn.id).includes(historySearch) ||
      txn.customer_name?.toLowerCase().includes(historySearch.toLowerCase()) ||
      txn.payment_method?.toLowerCase().includes(historySearch.toLowerCase());
    return matchesSearch && (historyStatus === 'all' || txn.status === historyStatus);
  }), [transactions, historySearch, historyStatus]);

  const summarizeTxnItems = (txn: SaleTransaction) => {
    const items = txn.items || [];
    if (!items.length) return '—';
    const s = items.map((i: { product_name?: string; quantity?: number }) =>
      `${i.product_name ?? 'Item'} ×${i.quantity ?? 0}`).join(', ');
    return s.length > 80 ? `${s.slice(0, 80)}…` : s;
  };

  const exportSalesCsv = () => {
    const rows = [
      ['Sale ID', 'Date', 'Customer', 'Line count', 'Items summary', 'Subtotal', 'Tax', 'Total', 'Payment', 'Status'],
      ...filteredTransactions.map((txn) => [
        `TXN-${txn.id}`, new Date(txn.created_at).toLocaleString(),
        txn.customer_name || 'Walk-in', txn.items?.length ?? 0, summarizeTxnItems(txn),
        String(txn.subtotal_amount ?? ''), String(txn.tax_amount ?? ''),
        txn.total_amount?.toFixed(2) ?? '', txn.payment_method ?? '', txn.status ?? '',
      ]),
    ];
    const csv = rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `sales-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor); anchor.click(); document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  // ── Print receipt — Unit and Line columns removed ─────────────────────
  const printSaleReceipt = (txn: SaleTransaction) => {
    const lines = txn.items || [];
    const sub = txn.subtotal_amount != null ? Number(txn.subtotal_amount)
      : lines.reduce((s, it) => s + Number(it.price_at_sale) * Number(it.quantity), 0);
    const tax = txn.tax_amount != null ? Number(txn.tax_amount) : 0;
    const rowsHtml = lines.map((item: Record<string, unknown>) => {
      const name = String(item.product_name ?? item.name ?? item.product ?? 'Item');
      const qty = Number(item.quantity ?? 0);
      return `<tr><td>${name}</td><td>${qty}</td></tr>`;
    }).join('');
    const receiptHtml = `<html><head><title>Sale Receipt</title><style>
      body{font-family:Arial,sans-serif;padding:20px}h1{font-size:18px;margin-bottom:10px}
      table{width:100%;border-collapse:collapse;margin-top:10px}td,th{border:1px solid #ddd;padding:8px;text-align:left}
      th{background:#f4f4f4}.totals{margin-top:16px;font-size:14px}.totals p{margin:4px 0}
    </style></head><body>
      <h1>Sale Receipt</h1>
      <p><strong>Sale ID:</strong> TXN-${txn.id}</p>
      <p><strong>Date:</strong> ${new Date(txn.created_at).toLocaleString()}</p>
      <p><strong>Customer:</strong> ${txn.customer_name || 'Walk-in'}</p>
      <p><strong>Payment Method:</strong> ${txn.payment_method || 'N/A'}</p>
      <table><thead><tr><th>Item</th><th>Qty</th></tr></thead>
      <tbody>${rowsHtml || '<tr><td colspan="2">No line items</td></tr>'}</tbody></table>
      <div class="totals">
        <p><strong>Subtotal:</strong> ${formatPkr(sub)}</p>
        <p><strong>Tax:</strong> ${formatPkr(tax)}</p>
        <p><strong>Total:</strong> ${formatPkr(Number(txn.total_amount))}</p>
      </div>
    </body></html>`;
    const printWindow = window.open('', '_blank');
    if (printWindow) { printWindow.document.write(receiptHtml); printWindow.document.close(); printWindow.focus(); printWindow.print(); }
  };

  const resumeHeldOrder = async (order: any) => {
    const pid = (item: any) => String(item.product ?? item.id ?? '').trim();
    const restoredCart = (order.items_json || []).map((item: any) => ({
      id: pid(item), name: item.name || 'Product',
      price: Number(item.price) || 0, quantity: Number(item.quantity) || 0, product: pid(item),
    }));
    if (!restoredCart.length || restoredCart.some((row) => !row.product || row.quantity < 1)) {
      toast.error('Held order is missing valid products'); return;
    }
    try {
      await deleteHeldOrder(order.id);
      setCart(restoredCart); setResumedHeldOrderId(null);
      setHeldOrders((prev) => prev.filter((h) => String(h.id) !== String(order.id)));
      navigate('/pos'); toast.success('Held order loaded at the register');
    } catch { toast.error('Could not resume held order'); }
  };

  const deleteHeld = async (orderId: string) => {
    try { await deleteHeldOrder(orderId); toast.success('Held order deleted'); await refreshHeldOrdersList(); }
    catch { toast.error('Failed to delete held order'); }
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  const filteredProducts = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.barcode && item.barcode.includes(searchTerm));
    const itemCatName = typeof item.category === 'object'
      ? item.category?.name || 'Uncategorized' : item.category || 'Uncategorized';
    return matchesSearch && (categoryFilter === 'all' || itemCatName === categoryFilter);
  });

  // ── Sale History view ────────────────────────────────────────────────────
  if (activeView === 'sale-history') {
    return (
      <>
        <div className="h-full min-h-0 overflow-y-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">Review past transactions and payment details.</p>
            <Button variant="outline" size="sm" onClick={exportSalesCsv}>
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
          </div>
          <Card className="p-4 border-slate-200">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <Input placeholder="Search by Sale ID, Customer, or Payment" value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)} className="w-full" />
              </div>
              <Select value={historyStatus} onValueChange={(v) => setHistoryStatus(v as any)}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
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
                  <TableHead>Sale ID</TableHead><TableHead>Date & Time</TableHead>
                  <TableHead>Customer</TableHead><TableHead>Lines</TableHead>
                  <TableHead className="min-w-[200px]">Items</TableHead>
                  <TableHead>Subtotal / Tax</TableHead><TableHead>Total</TableHead>
                  <TableHead>Payment</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.map((txn) => (
                  <TableRow key={txn.id}>
                    <TableCell className="font-medium">TXN-{txn.id}</TableCell>
                    <TableCell>{new Date(txn.created_at).toLocaleString()}</TableCell>
                    <TableCell>{txn.customer_name}</TableCell>
                    <TableCell>{txn.items?.length ?? 0}</TableCell>
                    <TableCell className="max-w-xs text-sm text-slate-600">{summarizeTxnItems(txn)}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      <div>{formatPkr(Number(txn.subtotal_amount ?? 0))}</div>
                      <div className="text-slate-500">Tax {formatPkr(Number(txn.tax_amount ?? 0))}</div>
                    </TableCell>
                    <TableCell>{formatPkr(txn.total_amount)}</TableCell>
                    <TableCell>{txn.payment_method}</TableCell>
                    <TableCell>
                      <Badge className={txn.status === 'completed' ? 'bg-green-100 text-green-700'
                        : txn.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}>
                        {txn.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => setHistoryDetailTxn(txn)}>Details</Button>
                        <Button variant="outline" size="sm" onClick={() => printSaleReceipt(txn)}>Print</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>

        <Dialog open={!!historyDetailTxn} onOpenChange={(open) => !open && setHistoryDetailTxn(null)}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Sale TXN-{historyDetailTxn?.id}</DialogTitle>
              <DialogDescription>View transaction details and line items</DialogDescription>
            </DialogHeader>
            {historyDetailTxn && (
              <div className="space-y-4 text-sm">
                <p className="text-slate-600">{new Date(historyDetailTxn.created_at).toLocaleString()}</p>
                <p><span className="font-medium">Customer:</span> {historyDetailTxn.customer_name || 'Walk-in'}</p>
                <p><span className="font-medium">Payment:</span> {historyDetailTxn.payment_method}</p>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {(historyDetailTxn.items || []).map((row: any) => {
                      const qty = Number(row.quantity ?? 0);
                      return (
                        <TableRow key={String(row.id ?? `${row.product_name}-${qty}`)}>
                          <TableCell>{row.product_name ?? 'Item'}</TableCell>
                          <TableCell className="text-right">{qty}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <div className="space-y-1 border-t pt-3 text-slate-800">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatPkr(Number(historyDetailTxn.subtotal_amount ?? 0))}</span></div>
                  <div className="flex justify-between text-slate-600"><span>Tax</span><span>{formatPkr(Number(historyDetailTxn.tax_amount ?? 0))}</span></div>
                  <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{formatPkr(Number(historyDetailTxn.total_amount))}</span></div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => printSaleReceipt(historyDetailTxn)}>Print receipt</Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // ── Hold Orders view ─────────────────────────────────────────────────────
  if (activeView === 'hold-orders') {
    return (
      <div className="h-full min-h-0 overflow-y-auto space-y-6">
        <p className="text-sm text-slate-600">Resume or remove orders saved from the register.</p>
        <Card className="border-slate-200 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hold ID</TableHead><TableHead>Date</TableHead><TableHead>Customer</TableHead>
                <TableHead>Items</TableHead><TableHead>Total</TableHead><TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {heldOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">HOLD-{order.id}</TableCell>
                  <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>{order.customer_name}</TableCell>
                  <TableCell>{order.items_json.length}</TableCell>
                  <TableCell>{formatPkr(order.total_amount)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => resumeHeldOrder(order)}>Resume</Button>
                      <Button variant="destructive" size="sm" onClick={() => deleteHeld(order.id)}>Delete</Button>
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

  // ── POS Register view ────────────────────────────────────────────────────
  return (
    <>
      <div className="flex h-full min-h-0 gap-4 lg:gap-5">
        <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">

          <div className="relative flex gap-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search by name, SKU or barcode"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-11 flex-1 pl-10"
            />
            <Button
              variant="outline" size="icon" className="h-11 w-11 shrink-0"
              title="Scan barcode" disabled={scanLoading}
              onClick={() => setShowScanner(true)}
            >
              {scanLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Barcode className="h-5 w-5" />}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {categoryOptions.map((cat) => (
              <button key={cat} type="button" onClick={() => setCategoryFilter(cat)}
                className={cn('rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                  categoryFilter === cat
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50')}>
                {cat === 'all' ? 'All' : cat}
              </button>
            ))}
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto pb-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {isLoading ? (
              <div className="col-span-full flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="col-span-full py-12 text-center text-slate-500">No products found</div>
            ) : (
              filteredProducts.map((product) => (
                <Card key={product.id}
                  className="flex cursor-pointer flex-col border-slate-200 p-3 shadow-sm transition-shadow hover:shadow-md"
                  onClick={() => addToCart(product)}>
                  <div className="mb-2 aspect-square overflow-hidden rounded-lg bg-slate-100">
                    {product.image_url
                      ? <img src={product.image_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                      : <div className="flex h-full items-center justify-center text-4xl text-slate-400">📦</div>}
                  </div>
                  <h4 className="line-clamp-2 text-sm font-semibold text-slate-900">{product.name}</h4>
                  <p className="mt-0.5 text-xs text-slate-500">SKU: {product.sku}</p>
                  <p className="mt-2 text-base font-bold text-blue-600">{formatPkr(product.price)}</p>
                </Card>
              ))
            )}
          </div>
        </section>

        <aside className="flex w-full shrink-0 flex-col border-l border-slate-200 pl-4 lg:w-[340px] lg:pl-5">
          <Card className="flex h-full min-h-0 flex-col border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-4">
              <h3 className="text-lg font-semibold text-slate-900">Current Order</h3>
              <p className="text-sm text-slate-500">{cart.reduce((n, i) => n + i.quantity, 0)} Items</p>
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
                        <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0 text-red-600"
                          onClick={() => removeFromCart(item.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => updateQuantity(item.id, -1)}>
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => updateQuantity(item.id, 1)}>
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
                <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatPkr(subtotal)}</span></div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax (GST {(TAX_RATE * 100).toFixed(0)}%)</span><span>{formatPkr(tax)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold text-blue-600">
                  <span>Total</span><span>{formatPkr(total)}</span>
                </div>
              </div>
              <Button className="h-11 w-full bg-slate-900 text-white hover:bg-slate-800"
                disabled={cart.length === 0} onClick={completeSale}>
                <Check className="mr-2 h-4 w-4" /> Complete Sale
              </Button>
              <Button variant="secondary" className="h-11 w-full"
                disabled={cart.length === 0} onClick={() => setShowHoldDialog(true)}>
                <Pause className="mr-2 h-4 w-4" /> Hold Sale
              </Button>
            </div>
          </Card>
        </aside>
      </div>

      {/* Hold Sale dialog */}
      <Dialog open={showHoldDialog} onOpenChange={setShowHoldDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hold Sale</DialogTitle>
            <DialogDescription>
              Save this order to Hold Orders so you can resume it later from the sidebar.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowHoldDialog(false)}>Cancel</Button>
              <Button onClick={holdOrder}>Confirm</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Receipt dialog — Unit and Line columns removed */}
      <Dialog open={showReceiptDialog} onOpenChange={setShowReceiptDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Receipt — Sale TXN-{lastReceipt?.id}</DialogTitle>
            <DialogDescription>Sale receipt details and payment information</DialogDescription>
          </DialogHeader>
          {lastReceipt && (
            <div className="space-y-3 text-sm">
              <p className="text-slate-600">{new Date(lastReceipt.created_at).toLocaleString()}</p>
              <p><span className="font-medium">Customer:</span> {lastReceipt.customer_name || 'Walk-in'}</p>
              <p><span className="font-medium">Payment:</span> {lastReceipt.payment_method}</p>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {(lastReceipt.items || []).map((row: any) => {
                    const qty = Number(row.quantity ?? 0);
                    return (
                      <TableRow key={String(row.id ?? `${row.product_name}-${qty}`)}>
                        <TableCell>{row.product_name ?? 'Item'}</TableCell>
                        <TableCell className="text-right">{qty}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="space-y-1 border-t pt-3">
                <div className="flex justify-between text-slate-700"><span>Subtotal</span><span>{formatPkr(Number(lastReceipt.subtotal_amount ?? 0))}</span></div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax (GST {(TAX_RATE * 100).toFixed(0)}%)</span><span>{formatPkr(Number(lastReceipt.tax_amount ?? 0))}</span>
                </div>
                <div className="flex justify-between text-base font-semibold text-slate-900">
                  <span>Total</span><span>{formatPkr(Number(lastReceipt.total_amount))}</span>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => printSaleReceipt(lastReceipt)}>Print</Button>
                <Button onClick={() => setShowReceiptDialog(false)}>Close</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <BarcodeScannerDialog
        open={showScanner}
        onClose={() => setShowScanner(false)}
        onDetected={handleBarcodeScan}
      />
    </>
  );
};