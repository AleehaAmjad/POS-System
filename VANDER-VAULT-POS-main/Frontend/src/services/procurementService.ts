import apiClient from '@/api/apiClient';

function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)) {
    return (data as { results: T[] }).results;
  }
  return [];
}

export type Vendor = {
  id: number | string;
  name: string;
  contact_person: string;
  email: string;
  phone: string;
  tax_id: string;
  address: string;
  status: 'active' | 'inactive' | 'cancelled';
};

export type PurchaseOrder = {
  id: number | string;
  po_number: string;
  vendor: number | string;
  vendor_name: string;
  order_date: string;
  expected_delivery_date: string;
  items_count: number;
  total_amount: number;
  status: 'draft' | 'sent' | 'received';
};

export type VendorPayload = Omit<Vendor, 'id'>;
export type PurchaseOrderPayload = Omit<PurchaseOrder, 'id' | 'vendor_name'>;

export const getVendors = async (): Promise<Vendor[]> => {
  const response = await apiClient.get('procurement/vendors/');
  return unwrapList<Vendor>(response.data);
};

export const createVendor = async (vendor: VendorPayload): Promise<Vendor> => {
  const response = await apiClient.post('procurement/vendors/', vendor);
  return response.data;
};

export const updateVendor = async (id: number | string, vendor: Partial<VendorPayload>): Promise<Vendor> => {
  const response = await apiClient.put(`procurement/vendors/${id}/`, vendor);
  return response.data;
};

export const deleteVendor = async (id: number | string): Promise<void> => {
  await apiClient.delete(`procurement/vendors/${id}/`);
};

export const getPurchaseOrders = async (): Promise<PurchaseOrder[]> => {
  const response = await apiClient.get('procurement/purchase-orders/');
  return unwrapList<PurchaseOrder>(response.data);
};

export const createPurchaseOrder = async (order: PurchaseOrderPayload): Promise<PurchaseOrder> => {
  const response = await apiClient.post('procurement/purchase-orders/', order);
  return response.data;
};

export const updatePurchaseOrder = async (
  id: number | string,
  order: Partial<PurchaseOrderPayload>
): Promise<PurchaseOrder> => {
  const response = await apiClient.put(`procurement/purchase-orders/${id}/`, order);
  return response.data;
};

export const deletePurchaseOrder = async (id: number | string): Promise<void> => {
  await apiClient.delete(`procurement/purchase-orders/${id}/`);
};
