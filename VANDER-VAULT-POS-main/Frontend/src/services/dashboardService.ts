import apiClient from '@/api/apiClient';

export type DashboardSummary = Record<string, unknown>;

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await apiClient.get<DashboardSummary>('dashboard/summary/');
  return data;
}
