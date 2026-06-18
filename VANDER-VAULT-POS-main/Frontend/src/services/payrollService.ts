import apiClient from '@/api/apiClient';

export type PayrollRunRow = {
  id: number;
  period_start: string;
  period_end: string;
  status: string;
  notes: string;
  lines: unknown[];
};

export async function listPayrollRuns(): Promise<PayrollRunRow[]> {
  const { data } = await apiClient.get<PayrollRunRow[]>('payroll/runs/');
  return data;
}

export async function createPayrollRun(body: {
  period_start: string;
  period_end: string;
  notes?: string;
}): Promise<PayrollRunRow> {
  const { data } = await apiClient.post<PayrollRunRow>('payroll/runs/', body);
  return data;
}

export async function payrollAction(
  runId: number,
  action: 'calculate' | 'submit' | 'approve' | 'post_gl' | 'reverse_gl'
): Promise<PayrollRunRow> {
  const { data } = await apiClient.post<PayrollRunRow>(`payroll/runs/${runId}/${action}/`);
  return data;
}
