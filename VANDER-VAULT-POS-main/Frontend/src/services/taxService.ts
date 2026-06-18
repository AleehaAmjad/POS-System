import apiClient from '@/api/apiClient';

export type PayrollTaxLineRecord = {
  id: string;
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

export type SalesTaxRecordRow = {
  id: string;
  month: string;
  monthNumber?: number;
  year: number;
  totalSales: number;
  taxableAmount: number;
  gstCollected: number;
  salesTaxCollected: number;
  totalTaxCollected: number;
  status: string;
};

export type TaxEmployeeRow = {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joiningDate: string;
  salary: number;
  status: string;
  taxExemption: number;
  ntnNumber: string;
};

export type TaxAlertRow = {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low' | string;
  date: string;
  status: 'active' | 'resolved' | string;
  type: 'deadline' | 'compliance' | 'calculation' | string;
};

export type TaxAuditLogRow = {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
};

export type ComplianceRecordRow = {
  id: string;
  date: string;
  complianceType: string;
  description: string;
  status: 'compliant' | 'non-compliant' | 'under-review' | string;
  filingReference?: string | null;
};

export type FbrFilingRow = {
  id: string;
  filingType: string;
  month: string;
  year: number;
  amount: number;
  filingDate: string;
  dueDate: string;
  status: 'filed' | 'pending' | 'overdue' | string;
  referenceNumber?: string | null;
};

export type ProductTaxMappingRow = {
  id: string;
  productCode: string;
  productName: string;
  category: string;
  gstRate: number;
  salesTaxRate: number;
  status: string;
};

export type PayrollRunSummaryRow = {
  id: number;
  periodStart: string;
  periodEnd: string;
  withholdings: number;
  status: string;
};

export type AnnualTaxSummaryBlock = {
  totalPayrollTax: number;
  totalSalesTax: number;
  totalEOBI: number;
  totalTaxCollected: number;
  totalEmployees: number;
  totalPayrollProcessed: number;
  taxableIncome: number;
  taxDue: number;
  effectiveRate: number;
};

export type TaxOverview = {
  year: number;
  annual: {
    totalTaxCollected: number;
    totalSales: number;
    salesTaxCollected?: number;
    payrollWithholdings?: number;
  };
  annualTaxSummary: AnnualTaxSummaryBlock;
  monthly: Record<string, { totalTax: number; salesTax: number; payrollTax: number; eobi: number }>;
  alerts: TaxAlertRow[];
  salesTaxRecords: SalesTaxRecordRow[];
  payrollRecords: PayrollTaxLineRecord[];
  payrollRunSummaries?: PayrollRunSummaryRow[];
  complianceHistory: ComplianceRecordRow[];
  fbrFilings: FbrFilingRow[];
  productTaxMappings: ProductTaxMappingRow[];
  auditLogs: TaxAuditLogRow[];
  employees: TaxEmployeeRow[];
};

export async function fetchTaxOverview(year?: number): Promise<TaxOverview> {
  const params = year != null ? { year } : {};
  const { data } = await apiClient.get<TaxOverview>('tax/overview/', { params });
  return data;
}

export function monthlyTaxFromOverview(overview: TaxOverview, month: string, year: number) {
  const payrollData = overview.payrollRecords.filter((r) => r.month === month && r.year === year);
  const salesData = overview.salesTaxRecords.find((r) => r.month === month && r.year === year);
  const payrollTax = payrollData.reduce((sum, r) => sum + r.incomeTax, 0);
  const eobi = payrollData.reduce((sum, r) => sum + r.eobi, 0);
  const salesTax = salesData?.totalTaxCollected ?? 0;
  return {
    month,
    year,
    payrollTax: Math.round(payrollTax),
    salesTax,
    eobi: Math.round(eobi),
    totalTax: Math.round(payrollTax + salesTax + eobi),
  };
}
