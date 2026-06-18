import apiClient from '@/api/apiClient';
import type { InventoryProductItem } from '@/types/inventory';


/** DRF may return a bare array or `{ results: [...] }` depending on project settings. */
export function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)) {
    return (data as { results: T[] }).results;
  }
  return [];
}

/** Two decimal places — avoids float noise that breaks Django DecimalField(max_digits=12, decimal_places=2). */
export function money2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

export type SaleTransaction = {
  id: string;
  created_at: string;
  customer_name: string;
  subtotal_amount?: number;
  tax_amount?: number;
  total_amount: number;
  status: string;
  items: any[];
  payment_method: string;
};

export type HeldOrder = {
  id: string;
  customer_name: string;
  total_amount: number;
  items_json: any;
};

export type ProductPayload = {
  name: string;
  sku: string;
  category: number | string | null;
  price: number;
  quantity: number;
  reorder_level: number;
};

export const getInventoryItems = async (): Promise<InventoryProductItem[]> => {
  const response = await apiClient.get('inventory/products/');
  const rows = unwrapList<Record<string, unknown>>(response.data);
  return rows.map((item: any) => {
    const category = item.category_name
      ? { id: item.category, name: item.category_name }
      : item.category;

    return {
      ...item,
      category,
      reorder_level: item.reorder_level ?? item.reorderLevel ?? 0,
    };
  });
};

export const getSaleTransactions = async (): Promise<SaleTransaction[]> => {
  const response = await apiClient.get('sales/transactions/');
  return unwrapList<SaleTransaction>(response.data);
};

export const getHeldOrders = async (): Promise<HeldOrder[]> => {
  const response = await apiClient.get('sales/held-orders/');
  return unwrapList<HeldOrder>(response.data);
};

export const addProduct = async (product: ProductPayload) => {
  const response = await apiClient.post('inventory/products/', product);
  return response.data;
};

export const updateProduct = async (id: string | number, product: Partial<ProductPayload>) => {
  const response = await apiClient.put(`inventory/products/${id}/`, product);
  return response.data;
};

export const deleteProduct = async (id: string | number) => {
  const response = await apiClient.delete(`inventory/products/${id}/`);
  return response.data;
};

export type CategoryRow = { id: number | string; name: string; description?: string; store?: number };

export const getCategories = async (): Promise<CategoryRow[]> => {
  const response = await apiClient.get('inventory/categories/');
  return unwrapList<CategoryRow>(response.data);
};

export const createCategory = async (name: string) => {
  const response = await apiClient.post('inventory/categories/', { name });
  return response.data;
};

export const completeSale = async (
  cart: { product: string; quantity: number; price_at_sale: number }[],
  paymentMethod: string,
  customerName: string = 'Walk-in',
  subtotalAmount?: number,
  taxAmount?: number,
  heldOrderId?: number | string | null,
) => {
  const rawSub = subtotalAmount ?? cart.reduce((acc, item) => acc + item.price_at_sale * item.quantity, 0);
  const rawTax = taxAmount ?? 0;
  const subtotal = money2(rawSub);
  const tax = money2(rawTax);
  const total = money2(subtotal + tax);

  const payload: Record<string, unknown> = {
    customer_name: customerName,
    subtotal_amount: subtotal,
    tax_amount: tax,
    total_amount: total,
    payment_method: paymentMethod === 'Wallet' ? 'Wallet' : paymentMethod,
    items: cart.map((item) => ({
      ...item,
      price_at_sale: money2(item.price_at_sale),
    })),
  };
  if (heldOrderId != null && heldOrderId !== '') {
    payload.held_order_id = Number(heldOrderId);
  }

  const response = await apiClient.post('sales/transactions/', payload);
  return response.data;
};

export const deleteHeldOrder = async (id: string | number) => {
  const response = await apiClient.delete(`sales/held-orders/${id}/`);
  return response.data;
};

export const holdOrder = async (order: { customer_name: string; total_amount: number; items_json: any }): Promise<HeldOrder> => {
  const response = await apiClient.post('sales/held-orders/', order);
  return response.data;
};

export async function scanProductByBarcode(code: string): Promise<InventoryProductItem | null> {
  try {
    const res = await apiClient.get('inventory/scan/', { params: { barcode: code } });
    if (res.data) return res.data;
  } catch {
    // barcode not found, fall through to SKU
  }
  try {
    const res2 = await apiClient.get('inventory/scan/', { params: { sku: code } });
    return res2.data ?? null;
  } catch {
    return null;
  }
}