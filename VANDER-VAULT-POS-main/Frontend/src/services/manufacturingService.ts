import axios from 'axios';
import apiClient from '@/api/apiClient';

export type BomLineRow = {
  id: number;
  component_name: string;
  quantity: string;
  unit_cost: string;
  product: number | null;
  line_cost: string;
};

export type BomRow = {
  id: number;
  code: string;
  product_name: string;
  components_count: number;
  total_cost: string;
  status: string;
  lines?: BomLineRow[];
  created_at: string;
};

export type BomLineInput = {
  component_name: string;
  quantity: string;
  unit_cost: string;
  product?: number | null;
};

export type BomPayload = {
  code: string;
  product_name: string;
  status: 'active' | 'draft';
  lines: BomLineInput[];
};

export type ProductionOrderRow = {
  id: number;
  code: string;
  product_name: string;
  bom: number | null;
  bom_code: string | null;
  quantity: number;
  standard_cost_per_unit: string;
  progress_percent: number;
  materials_cost: string;
  labor_cost: string;
  status: 'planned' | 'in_progress' | 'completed';
  start_date: string | null;
  expected_date: string | null;
  wip_value: string;
  created_at: string;
};

export type ProductionOrderPayload = {
  code: string;
  product_name: string;
  bom?: number | null;
  quantity: number;
  standard_cost_per_unit?: string;
  progress_percent?: number;
  materials_cost?: string;
  labor_cost?: string;
  status?: ProductionOrderRow['status'];
  start_date?: string | null;
  expected_date?: string | null;
};

export type ProductionOrderUpdatePayload = Partial<ProductionOrderPayload>;

export type WipSummaryOrder = {
  id: number;
  code: string;
  product_name: string;
  quantity: number;
  progress_percent: number;
  stage: string;
  materials_cost: number;
  labor_cost: number;
  wip_value: number;
  total_cost: number;
  start_date: string | null;
  expected_date: string | null;
};

export type WipSummary = {
  active_jobs: number;
  total_wip_value: number;
  total_materials_cost: number;
  total_labor_cost: number;
  orders: WipSummaryOrder[];
};

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data as Record<string, unknown>;
    if (typeof data.detail === 'string') return data.detail;
    if (Array.isArray(data.detail) && data.detail.length) return String(data.detail[0]);
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      if (Array.isArray(val) && val.length) return `${firstKey}: ${val[0]}`;
      if (typeof val === 'string') return `${firstKey}: ${val}`;
    }
  }
  return fallback;
}

export async function getBoms(): Promise<BomRow[]> {
  const { data } = await apiClient.get<BomRow[]>('manufacturing/boms/');
  return data;
}

export async function getBom(id: number): Promise<BomRow> {
  const { data } = await apiClient.get<BomRow>(`manufacturing/boms/${id}/`);
  return data;
}

export async function createBom(payload: BomPayload): Promise<BomRow> {
  const { data } = await apiClient.post<BomRow>('manufacturing/boms/', payload);
  return data;
}

export async function updateBom(id: number, payload: BomPayload): Promise<BomRow> {
  const { data } = await apiClient.patch<BomRow>(`manufacturing/boms/${id}/`, payload);
  return data;
}

export async function deleteBom(id: number): Promise<void> {
  await apiClient.delete(`manufacturing/boms/${id}/`);
}

export async function getProductionOrders(): Promise<ProductionOrderRow[]> {
  const { data } = await apiClient.get<ProductionOrderRow[]>('manufacturing/production-orders/');
  return data;
}

export async function createProductionOrder(payload: ProductionOrderPayload): Promise<ProductionOrderRow> {
  const { data } = await apiClient.post<ProductionOrderRow>('manufacturing/production-orders/', payload);
  return data;
}

export async function updateProductionOrder(
  id: number,
  payload: Partial<ProductionOrderPayload>,
): Promise<ProductionOrderRow> {
  const { data } = await apiClient.patch<ProductionOrderRow>(
    `manufacturing/production-orders/${id}/`,
    payload,
  );
  return data;
}

export async function deleteProductionOrder(id: number): Promise<void> {
  await apiClient.delete(`manufacturing/production-orders/${id}/`);
}

export async function startOrder(id: number): Promise<ProductionOrderRow> {
  const { data } = await apiClient.post<ProductionOrderRow>(
    `manufacturing/production-orders/${id}/start/`,
  );
  return data;
}

export async function completeOrder(id: number): Promise<ProductionOrderRow> {
  const { data } = await apiClient.post<ProductionOrderRow>(
    `manufacturing/production-orders/${id}/complete/`,
  );
  return data;
}

export async function getWipSummary(): Promise<WipSummary> {
  const { data } = await apiClient.get<WipSummary>('manufacturing/wip-summary/');
  return data;
}
