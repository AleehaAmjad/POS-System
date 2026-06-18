import { payrollAPI, unwrapResults } from './api';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export type PayrollFlatRecord = {
  employeeId: string;
  employeeName: string;
  month: string;
  year: number;
  basicSalary: number;
  allowances: number;
  grossSalary: number;
  incomeTax: number;
  eobi: number;
  otherDeductions: number;
  netSalary: number;
  status: string;
};

/** Loads all payroll run line items for a calendar year (for tax / reporting UIs). */
export async function loadPayrollRecordsForYear(year: number): Promise<PayrollFlatRecord[]> {
  const { data } = await payrollAPI.runs({ year, page_size: 100 });
  const runs = unwrapResults(data) as { id: number; month: number; year: number }[];
  const inYear = runs.filter((r) => Number(r.year) === year);
  const details = await Promise.all(
    inYear.map((r) =>
      payrollAPI
        .run(r.id)
        .then((res) => res.data)
        .catch(() => null)
    )
  );
  const out: PayrollFlatRecord[] = [];
  for (const detail of details) {
    if (!detail || !Array.isArray((detail as { entries?: unknown[] }).entries)) continue;
    const d = detail as {
      month: number;
      year: number;
      status?: string;
      entries: Record<string, unknown>[];
    };
    const monthName = MONTHS[(d.month || 1) - 1] || String(d.month);
    const st = String(d.status || 'draft');
    for (const e of d.entries) {
      const house = Number(e.house_allowance ?? 0);
      const transport = Number(e.transport ?? 0);
      const medical = Number(e.medical ?? 0);
      const otherA = Number(e.other_allowances ?? 0);
      out.push({
        employeeId: String(e.emp_code ?? ''),
        employeeName: String(e.employee_name ?? ''),
        month: monthName,
        year: Number(d.year),
        basicSalary: Number(e.basic_salary ?? 0),
        allowances: house + transport + medical + otherA,
        grossSalary: Number(e.gross_salary ?? 0),
        incomeTax: Number(e.income_tax ?? 0),
        eobi: Number(e.eobi ?? 0),
        otherDeductions: Number(e.other_deductions ?? 0),
        netSalary: Number(e.net_salary ?? 0),
        status: st,
      });
    }
  }
  return out;
}
