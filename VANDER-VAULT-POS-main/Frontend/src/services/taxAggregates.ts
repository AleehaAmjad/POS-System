import { taxV1API, unwrapResults } from './api';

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

export type SalesTaxMonthRow = {
  month: string;
  year: number;
  totalSales: number;
  taxableAmount: number;
  gstCollected: number;
  salesTaxCollected: number;
  totalTaxCollected: number;
  status: string;
};

/** Group posted sales transactions by calendar month (for Sales Tax Summary UI). */
export async function loadSalesTaxMonthlyForYear(year: number): Promise<SalesTaxMonthRow[]> {
  const { data } = await taxV1API.transactions({ page_size: 2000 });
  const txs = unwrapResults(data) as {
    created_at?: string;
    grand_total?: string | number;
    tax_total?: string | number;
    taxable_total?: string | number;
  }[];
  const byMonth = new Map<number, { sales: number; tax: number; taxable: number }>();
  for (let m = 1; m <= 12; m++) {
    byMonth.set(m, { sales: 0, tax: 0, taxable: 0 });
  }
  for (const t of txs) {
    if (!t.created_at) continue;
    const d = new Date(t.created_at);
    if (d.getFullYear() !== year) continue;
    const m = d.getMonth() + 1;
    const cur = byMonth.get(m)!;
    cur.sales += Number(t.grand_total ?? 0);
    cur.tax += Number(t.tax_total ?? 0);
    cur.taxable += Number(t.taxable_total ?? 0);
  }
  return Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    const v = byMonth.get(m)!;
    return {
      month: MONTHS[i],
      year,
      totalSales: v.sales,
      taxableAmount: v.taxable > 0 ? v.taxable : v.sales,
      gstCollected: v.tax,
      salesTaxCollected: 0,
      totalTaxCollected: v.tax,
      status: v.tax > 0 ? 'filed' : 'pending',
    };
  });
}
