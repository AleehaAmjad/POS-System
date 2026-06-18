// Mock data for HRMS with complete 2024 historical data

// System Setup Status
export interface SystemSetup {
  isSetupComplete: boolean;
  organizationSetupComplete: boolean;
  jobRoleSetupComplete: boolean;
  compensationSetupComplete: boolean;
  taxSetupComplete: boolean;
  payrollPolicySetupComplete: boolean;
  currentStep: number;
}

export const systemSetup: SystemSetup = {
  isSetupComplete: false, // ⭐ FALSE for first-time users
  organizationSetupComplete: false,
  jobRoleSetupComplete: false,
  compensationSetupComplete: false,
  taxSetupComplete: false,
  payrollPolicySetupComplete: false,
  currentStep: 1 // Start from step 1
};

// Organization Profile
export interface OrganizationProfile {
  id: string;
  companyName: string;
  industryType: string;
  businessCategory: 'government' | 'private' | 'retail' | 'manufacturing' | 'services' | 'sme';
  country: string;
  region: string;
  fiscalYearStart: string; // Month (e.g., "January", "July")
  taxAuthority: string; // e.g., "FBR", "IRS", "HMRC"
  currency: string;
  logo?: string;
  registrationNumber?: string;
  taxIdentificationNumber?: string;
  address?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export const organizationProfile: OrganizationProfile = {
  id: '1',
  companyName: 'TechCorp Solutions',
  industryType: 'Information Technology',
  businessCategory: 'private',
  country: 'Pakistan',
  region: 'Islamabad',
  fiscalYearStart: 'July',
  taxAuthority: 'FBR',
  currency: 'PKR',
  registrationNumber: 'PVT-2020-123456',
  taxIdentificationNumber: '1234567-8',
  address: 'Blue Area, Islamabad, Pakistan',
  contactEmail: 'info@techcorp.com',
  contactPhone: '+92-51-1234567'
};

// Department Configuration
export interface Department {
  id: string;
  name: string;
  code: string;
  headOfDepartment?: string;
  parentDepartment?: string;
  status: 'active' | 'inactive';
}

export const departments: Department[] = [
  { id: '1', name: 'Management', code: 'MGMT', status: 'active' },
  { id: '2', name: 'Engineering', code: 'ENG', headOfDepartment: 'CTO', status: 'active' },
  { id: '3', name: 'Marketing', code: 'MKT', status: 'active' },
  { id: '4', name: 'Sales', code: 'SLS', status: 'active' },
  { id: '5', name: 'HR', code: 'HR', status: 'active' },
  { id: '6', name: 'Finance', code: 'FIN', status: 'active' },
];

// Designation Configuration
export interface Designation {
  id: string;
  title: string;
  code: string;
  department: string;
  level: 'executive' | 'senior-management' | 'senior' | 'mid-level' | 'junior' | 'entry';
  reportsTo?: string;
  status: 'active' | 'inactive';
}

export const designations: Designation[] = [
  { id: '1', title: 'CEO', code: 'CEO', department: 'Management', level: 'executive', status: 'active' },
  { id: '2', title: 'CTO', code: 'CTO', department: 'Engineering', level: 'executive', reportsTo: 'CEO', status: 'active' },
  { id: '3', title: 'Tech Lead', code: 'TL', department: 'Engineering', level: 'senior-management', reportsTo: 'CTO', status: 'active' },
  { id: '4', title: 'Senior Developer', code: 'SSD', department: 'Engineering', level: 'senior', reportsTo: 'Tech Lead', status: 'active' },
  { id: '5', title: 'Junior Developer', code: 'JD', department: 'Engineering', level: 'junior', reportsTo: 'Senior Developer', status: 'active' },
  { id: '6', title: 'Marketing Head', code: 'MH', department: 'Marketing', level: 'senior-management', status: 'active' },
  { id: '7', title: 'Marketing Executive', code: 'ME', department: 'Marketing', level: 'mid-level', reportsTo: 'Marketing Head', status: 'active' },
  { id: '8', title: 'Sales Manager', code: 'SM', department: 'Sales', level: 'senior-management', status: 'active' },
  { id: '9', title: 'Sales Executive', code: 'SE', department: 'Sales', level: 'mid-level', reportsTo: 'Sales Manager', status: 'active' },
  { id: '10', title: 'HR Manager', code: 'HRM', department: 'HR', level: 'senior-management', status: 'active' },
  { id: '11', title: 'HR Executive', code: 'HRE', department: 'HR', level: 'mid-level', reportsTo: 'HR Manager', status: 'active' },
  { id: '12', title: 'Accountant', code: 'ACC', department: 'Finance', level: 'mid-level', status: 'active' },
  { id: '13', title: 'Finance Manager', code: 'FM', department: 'Finance', level: 'senior-management', status: 'active' },
];

// Pay Grade Configuration
export interface PayGrade {
  id: string;
  grade: string;
  description: string;
  minSalary: number;
  maxSalary: number;
  status: 'active' | 'inactive';
}

export const payGrades: PayGrade[] = [
  { id: '1', grade: 'Executive', description: 'C-Level Executives', minSalary: 400000, maxSalary: 1000000, status: 'active' },
  { id: '2', grade: 'Senior Management', description: 'Department Heads & Managers', minSalary: 120000, maxSalary: 250000, status: 'active' },
  { id: '3', grade: 'Senior', description: 'Senior Professionals', minSalary: 100000, maxSalary: 200000, status: 'active' },
  { id: '4', grade: 'Mid-Level', description: 'Mid-Level Professionals', minSalary: 60000, maxSalary: 120000, status: 'active' },
  { id: '5', grade: 'Junior', description: 'Junior Professionals', minSalary: 40000, maxSalary: 90000, status: 'active' },
  { id: '6', grade: 'Entry', description: 'Entry Level / Interns', minSalary: 25000, maxSalary: 50000, status: 'active' },
];

// Payroll Policy Configuration
export interface PayrollPolicy {
  id: string;
  salaryCycle: 'monthly' | 'bi-weekly' | 'weekly';
  paymentDate: number; // Day of month (1-31)
  overtimePolicy: 'enabled' | 'disabled';
  defaultOvertimeRate: number;
  lateDeductionEnabled: boolean;
  lateDeductionRate: number; // Per day
  absentDeductionEnabled: boolean;
  absentDeductionRate: number; // Per day
  workingDaysPerMonth: number;
  workingHoursPerDay: number;
  weekendDays: string[]; // e.g., ["Saturday", "Sunday"]
  probationPeriod: number; // in months
  noticePeriod: number; // in days
  gratuityEnabled: boolean;
  gratuityYearsRequired: number;
  providentFundEnabled: boolean;
  providentFundEmployeePercentage: number;
  providentFundEmployerPercentage: number;
}

export const payrollPolicy: PayrollPolicy = {
  id: '1',
  salaryCycle: 'monthly',
  paymentDate: 1,
  overtimePolicy: 'enabled',
  defaultOvertimeRate: 1.5,
  lateDeductionEnabled: true,
  lateDeductionRate: 500,
  absentDeductionEnabled: true,
  absentDeductionRate: 1500,
  workingDaysPerMonth: 22,
  workingHoursPerDay: 8,
  weekendDays: ['Saturday', 'Sunday'],
  probationPeriod: 3,
  noticePeriod: 30,
  gratuityEnabled: true,
  gratuityYearsRequired: 5,
  providentFundEnabled: true,
  providentFundEmployeePercentage: 10,
  providentFundEmployerPercentage: 10,
};

// Compensation Structure Data
export interface CompensationStructure {
  id: string;
  designation: string;
  payGrade: string;
  department: string;
  baseSalary: number;
  houseAllowance: number;
  transportAllowance: number;
  medicalAllowance: number;
  bonusPercentage: number;
  performanceBonusEligible: boolean;
  leaveEntitlement: number;
  overtimeEligible: boolean;
  overtimeRate: number;
  effectiveDate: string;
  status: 'active' | 'inactive';
}

export const compensationStructures: CompensationStructure[] = [
  { id: '1', designation: 'CEO', payGrade: 'Executive', department: 'Management', baseSalary: 500000, houseAllowance: 100000, transportAllowance: 50000, medicalAllowance: 30000, bonusPercentage: 50, performanceBonusEligible: true, leaveEntitlement: 30, overtimeEligible: false, overtimeRate: 0, effectiveDate: '2024-01-01', status: 'active' },
  { id: '2', designation: 'CTO', payGrade: 'Executive', department: 'Engineering', baseSalary: 450000, houseAllowance: 90000, transportAllowance: 45000, medicalAllowance: 25000, bonusPercentage: 45, performanceBonusEligible: true, leaveEntitlement: 30, overtimeEligible: false, overtimeRate: 0, effectiveDate: '2024-01-01', status: 'active' },
  { id: '3', designation: 'Tech Lead', payGrade: 'Senior Management', department: 'Engineering', baseSalary: 180000, houseAllowance: 36000, transportAllowance: 18000, medicalAllowance: 12000, bonusPercentage: 25, performanceBonusEligible: true, leaveEntitlement: 25, overtimeEligible: false, overtimeRate: 0, effectiveDate: '2024-01-01', status: 'active' },
  { id: '4', designation: 'Senior Developer', payGrade: 'Senior', department: 'Engineering', baseSalary: 150000, houseAllowance: 30000, transportAllowance: 15000, medicalAllowance: 10000, bonusPercentage: 20, performanceBonusEligible: true, leaveEntitlement: 22, overtimeEligible: true, overtimeRate: 1.5, effectiveDate: '2024-01-01', status: 'active' },
  { id: '5', designation: 'Junior Developer', payGrade: 'Junior', department: 'Engineering', baseSalary: 80000, houseAllowance: 16000, transportAllowance: 8000, medicalAllowance: 5000, bonusPercentage: 10, performanceBonusEligible: true, leaveEntitlement: 20, overtimeEligible: true, overtimeRate: 1.5, effectiveDate: '2024-01-01', status: 'active' },
  { id: '6', designation: 'Marketing Head', payGrade: 'Senior Management', department: 'Marketing', baseSalary: 140000, houseAllowance: 28000, transportAllowance: 14000, medicalAllowance: 10000, bonusPercentage: 20, performanceBonusEligible: true, leaveEntitlement: 25, overtimeEligible: false, overtimeRate: 0, effectiveDate: '2024-01-01', status: 'active' },
  { id: '7', designation: 'Marketing Executive', payGrade: 'Mid-Level', department: 'Marketing', baseSalary: 70000, houseAllowance: 14000, transportAllowance: 7000, medicalAllowance: 5000, bonusPercentage: 10, performanceBonusEligible: true, leaveEntitlement: 20, overtimeEligible: true, overtimeRate: 1.5, effectiveDate: '2024-01-01', status: 'active' },
  { id: '8', designation: 'Sales Manager', payGrade: 'Senior Management', department: 'Sales', baseSalary: 120000, houseAllowance: 24000, transportAllowance: 12000, medicalAllowance: 8000, bonusPercentage: 30, performanceBonusEligible: true, leaveEntitlement: 25, overtimeEligible: false, overtimeRate: 0, effectiveDate: '2024-01-01', status: 'active' },
  { id: '9', designation: 'Sales Executive', payGrade: 'Mid-Level', department: 'Sales', baseSalary: 75000, houseAllowance: 15000, transportAllowance: 7500, medicalAllowance: 5000, bonusPercentage: 15, performanceBonusEligible: true, leaveEntitlement: 20, overtimeEligible: true, overtimeRate: 1.5, effectiveDate: '2024-01-01', status: 'active' },
  { id: '10', designation: 'HR Manager', payGrade: 'Senior Management', department: 'HR', baseSalary: 130000, houseAllowance: 26000, transportAllowance: 13000, medicalAllowance: 9000, bonusPercentage: 20, performanceBonusEligible: true, leaveEntitlement: 25, overtimeEligible: false, overtimeRate: 0, effectiveDate: '2024-01-01', status: 'active' },
  { id: '11', designation: 'HR Executive', payGrade: 'Mid-Level', department: 'HR', baseSalary: 65000, houseAllowance: 13000, transportAllowance: 6500, medicalAllowance: 4500, bonusPercentage: 10, performanceBonusEligible: true, leaveEntitlement: 20, overtimeEligible: true, overtimeRate: 1.5, effectiveDate: '2024-01-01', status: 'active' },
  { id: '12', designation: 'Accountant', payGrade: 'Mid-Level', department: 'Finance', baseSalary: 110000, houseAllowance: 22000, transportAllowance: 11000, medicalAllowance: 7000, bonusPercentage: 15, performanceBonusEligible: true, leaveEntitlement: 22, overtimeEligible: true, overtimeRate: 1.5, effectiveDate: '2024-01-01', status: 'active' },
  { id: '13', designation: 'Finance Manager', payGrade: 'Senior Management', department: 'Finance', baseSalary: 160000, houseAllowance: 32000, transportAllowance: 16000, medicalAllowance: 11000, bonusPercentage: 20, performanceBonusEligible: true, leaveEntitlement: 25, overtimeEligible: false, overtimeRate: 0, effectiveDate: '2024-01-01', status: 'active' },
];

// Employee Data
export interface Employee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joiningDate: string;
  salary: number;
  status: 'active' | 'inactive';
  taxExemption: number;
  ntnNumber?: string;
}

export const employees: Employee[] = [
  { id: '1', employeeId: 'EMP001', name: 'Ahmed Khan', email: 'ahmed.khan@company.com', phone: '+92 300 1234567', department: 'Engineering', designation: 'Senior Developer', joiningDate: '2020-01-15', salary: 150000, status: 'active', taxExemption: 50000, ntnNumber: 'NTN001234' },
  { id: '2', employeeId: 'EMP002', name: 'Fatima Ali', email: 'fatima.ali@company.com', phone: '+92 301 2345678', department: 'Engineering', designation: 'Tech Lead', joiningDate: '2019-03-20', salary: 180000, status: 'active', taxExemption: 60000, ntnNumber: 'NTN001235' },
  { id: '3', employeeId: 'EMP003', name: 'Hassan Raza', email: 'hassan.raza@company.com', phone: '+92 302 3456789', department: 'Sales', designation: 'Sales Manager', joiningDate: '2021-06-10', salary: 120000, status: 'active', taxExemption: 40000, ntnNumber: 'NTN001236' },
  { id: '4', employeeId: 'EMP004', name: 'Ayesha Malik', email: 'ayesha.malik@company.com', phone: '+92 303 4567890', department: 'Marketing', designation: 'Marketing Head', joiningDate: '2020-09-05', salary: 140000, status: 'active', taxExemption: 45000, ntnNumber: 'NTN001237' },
  { id: '5', employeeId: 'EMP005', name: 'Bilal Ahmed', email: 'bilal.ahmed@company.com', phone: '+92 304 5678901', department: 'HR', designation: 'HR Manager', joiningDate: '2019-11-12', salary: 130000, status: 'active', taxExemption: 42000, ntnNumber: 'NTN001238' },
  { id: '6', employeeId: 'EMP006', name: 'Sana Tariq', email: 'sana.tariq@company.com', phone: '+92 305 6789012', department: 'Finance', designation: 'Accountant', joiningDate: '2021-02-18', salary: 110000, status: 'active', taxExemption: 35000, ntnNumber: 'NTN001239' },
  { id: '7', employeeId: 'EMP007', name: 'Usman Sheikh', email: 'usman.sheikh@company.com', phone: '+92 306 7890123', department: 'Engineering', designation: 'Junior Developer', joiningDate: '2022-04-01', salary: 80000, status: 'active', taxExemption: 25000, ntnNumber: 'NTN001240' },
  { id: '8', employeeId: 'EMP008', name: 'Zainab Hassan', email: 'zainab.hassan@company.com', phone: '+92 307 8901234', department: 'Sales', designation: 'Sales Executive', joiningDate: '2021-08-22', salary: 75000, status: 'active', taxExemption: 22000, ntnNumber: 'NTN001241' },
  { id: '9', employeeId: 'EMP009', name: 'Ali Haider', email: 'ali.haider@company.com', phone: '+92 308 9012345', department: 'Marketing', designation: 'Marketing Executive', joiningDate: '2022-01-10', salary: 70000, status: 'active', taxExemption: 20000, ntnNumber: 'NTN001242' },
  { id: '10', employeeId: 'EMP010', name: 'Maria Khan', email: 'maria.khan@company.com', phone: '+92 309 0123456', department: 'HR', designation: 'HR Executive', joiningDate: '2022-05-15', salary: 65000, status: 'active', taxExemption: 18000, ntnNumber: 'NTN001243' },
];

// Payroll Data for each month of 2024
export interface PayrollRecord {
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
  status: 'draft' | 'approved' | 'paid';
}

// Generate payroll for all 12 months of 2024
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const payrollRecords2024: PayrollRecord[] = [];
let recordId = 1;

employees.forEach((emp) => {
  months.forEach((month, index) => {
    const basicSalary = emp.salary;
    const allowances = basicSalary * 0.2; // 20% allowances
    const grossSalary = basicSalary + allowances;
    
    // Calculate income tax based on Pakistan tax slabs (simplified)
    let incomeTax = 0;
    const annualIncome = grossSalary * 12;
    const taxableIncome = annualIncome - emp.taxExemption;
    
    if (taxableIncome <= 600000) {
      incomeTax = 0;
    } else if (taxableIncome <= 1200000) {
      incomeTax = ((taxableIncome - 600000) * 0.025) / 12;
    } else if (taxableIncome <= 2400000) {
      incomeTax = (15000 + (taxableIncome - 1200000) * 0.125) / 12;
    } else if (taxableIncome <= 3600000) {
      incomeTax = (165000 + (taxableIncome - 2400000) * 0.20) / 12;
    } else if (taxableIncome <= 6000000) {
      incomeTax = (405000 + (taxableIncome - 3600000) * 0.25) / 12;
    } else {
      incomeTax = (1005000 + (taxableIncome - 6000000) * 0.35) / 12;
    }
    
    const eobi = 1000; // Fixed EOBI contribution
    const otherDeductions = 500;
    const netSalary = grossSalary - incomeTax - eobi - otherDeductions;
    
    payrollRecords2024.push({
      id: `PR${recordId.toString().padStart(4, '0')}`,
      employeeId: emp.employeeId,
      employeeName: emp.name,
      month,
      year: 2024,
      basicSalary,
      allowances,
      grossSalary,
      incomeTax: Math.round(incomeTax),
      eobi,
      otherDeductions,
      netSalary: Math.round(netSalary),
      status: 'paid',
    });
    recordId++;
  });
});

// Tax Configuration
export interface TaxConfig {
  id: string;
  taxType: string;
  rate: number;
  applicableFrom: string;
  status: 'active' | 'inactive';
}

export const taxConfigurations: TaxConfig[] = [
  { id: '1', taxType: 'Income Tax - Slab 1 (0-600K)', rate: 0, applicableFrom: '2024-01-01', status: 'active' },
  { id: '2', taxType: 'Income Tax - Slab 2 (600K-1.2M)', rate: 2.5, applicableFrom: '2024-01-01', status: 'active' },
  { id: '3', taxType: 'Income Tax - Slab 3 (1.2M-2.4M)', rate: 12.5, applicableFrom: '2024-01-01', status: 'active' },
  { id: '4', taxType: 'Income Tax - Slab 4 (2.4M-3.6M)', rate: 20, applicableFrom: '2024-01-01', status: 'active' },
  { id: '5', taxType: 'Income Tax - Slab 5 (3.6M-6M)', rate: 25, applicableFrom: '2024-01-01', status: 'active' },
  { id: '6', taxType: 'Income Tax - Slab 6 (Above 6M)', rate: 35, applicableFrom: '2024-01-01', status: 'active' },
  { id: '7', taxType: 'GST/Sales Tax', rate: 18, applicableFrom: '2024-01-01', status: 'active' },
  { id: '8', taxType: 'EOBI Contribution', rate: 1, applicableFrom: '2024-01-01', status: 'active' },
];

// Product Tax Mapping
export interface ProductTaxMapping {
  id: string;
  productCode: string;
  productName: string;
  category: string;
  gstRate: number;
  salesTaxRate: number;
  status: 'active' | 'inactive';
}

export const productTaxMappings: ProductTaxMapping[] = [
  { id: '1', productCode: 'PROD001', productName: 'Software License', category: 'Services', gstRate: 18, salesTaxRate: 0, status: 'active' },
  { id: '2', productCode: 'PROD002', productName: 'Consulting Services', category: 'Services', gstRate: 18, salesTaxRate: 0, status: 'active' },
  { id: '3', productCode: 'PROD003', productName: 'Hardware Equipment', category: 'Goods', gstRate: 18, salesTaxRate: 5, status: 'active' },
  { id: '4', productCode: 'PROD004', productName: 'Training Services', category: 'Services', gstRate: 18, salesTaxRate: 0, status: 'active' },
  { id: '5', productCode: 'PROD005', productName: 'Maintenance Contract', category: 'Services', gstRate: 18, salesTaxRate: 0, status: 'active' },
];

// Sales Tax Summary Data
export interface SalesTaxRecord {
  id: string;
  month: string;
  year: number;
  totalSales: number;
  taxableAmount: number;
  gstCollected: number;
  salesTaxCollected: number;
  totalTaxCollected: number;
  status: 'filed' | 'pending';
}

export const salesTaxRecords2024: SalesTaxRecord[] = months.map((month, index) => {
  const baseSales = 5000000 + Math.random() * 2000000;
  const taxableAmount = baseSales * 0.85; // 85% is taxable
  const gstCollected = taxableAmount * 0.18;
  const salesTaxCollected = taxableAmount * 0.05;
  
  return {
    id: `ST${(index + 1).toString().padStart(3, '0')}`,
    month,
    year: 2024,
    totalSales: Math.round(baseSales),
    taxableAmount: Math.round(taxableAmount),
    gstCollected: Math.round(gstCollected),
    salesTaxCollected: Math.round(salesTaxCollected),
    totalTaxCollected: Math.round(gstCollected + salesTaxCollected),
    status: 'filed',
  };
});

// FBR Filing Records
export interface FBRFiling {
  id: string;
  filingType: string;
  month: string;
  year: number;
  amount: number;
  filingDate: string;
  dueDate: string;
  status: 'filed' | 'pending' | 'overdue';
  referenceNumber?: string;
}

export const fbrFilings2024: FBRFiling[] = months.map((month, index) => {
  const monthNum = index + 1;
  const filingDate = `2024-${monthNum.toString().padStart(2, '0')}-15`;
  const dueDate = `2024-${monthNum.toString().padStart(2, '0')}-20`;
  
  return {
    id: `FBR${(index + 1).toString().padStart(3, '0')}`,
    filingType: 'Monthly Sales Tax Return',
    month,
    year: 2024,
    amount: salesTaxRecords2024[index].totalTaxCollected,
    filingDate,
    dueDate,
    status: 'filed',
    referenceNumber: `FBR2024${(index + 1).toString().padStart(2, '0')}REF`,
  };
});

// Tax Alerts
export interface TaxAlert {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  date: string;
  status: 'active' | 'resolved';
  type: 'deadline' | 'compliance' | 'calculation';
}

export const taxAlerts: TaxAlert[] = [
  {
    id: 'ALERT001',
    title: 'Quarterly Tax Return Due',
    description: 'Q4 2024 tax return filing deadline approaching on Dec 31, 2024',
    priority: 'high',
    date: '2024-12-10',
    status: 'active',
    type: 'deadline',
  },
  {
    id: 'ALERT002',
    title: 'Annual Tax Return Filing',
    description: 'Annual tax return for FY 2024 must be filed by Dec 31, 2024',
    priority: 'high',
    date: '2024-12-01',
    status: 'active',
    type: 'deadline',
  },
  {
    id: 'ALERT003',
    title: 'Tax Rate Update',
    description: 'New income tax slabs effective from Jan 1, 2025',
    priority: 'medium',
    date: '2024-11-15',
    status: 'resolved',
    type: 'compliance',
  },
  {
    id: 'ALERT004',
    title: 'GST Filing Reminder',
    description: 'November 2024 GST return filed successfully',
    priority: 'low',
    date: '2024-11-20',
    status: 'resolved',
    type: 'compliance',
  },
];

// Tax Audit Logs
export interface TaxAuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
}

export const taxAuditLogs: TaxAuditLog[] = [
  {
    id: 'LOG001',
    timestamp: '2024-12-15 10:30:45',
    user: 'admin@company.com',
    action: 'Updated Tax Configuration',
    module: 'Tax Configuration',
    details: 'Modified GST rate from 17% to 18%',
    ipAddress: '192.168.1.100',
  },
  {
    id: 'LOG002',
    timestamp: '2024-12-14 14:22:15',
    user: 'accountant@company.com',
    action: 'Generated Monthly Tax Report',
    module: 'Tax Reports',
    details: 'Generated tax report for November 2024',
    ipAddress: '192.168.1.101',
  },
  {
    id: 'LOG003',
    timestamp: '2024-12-13 09:15:30',
    user: 'accountant@company.com',
    action: 'Filed FBR Return',
    module: 'FBR Filing',
    details: 'Filed monthly sales tax return for November 2024',
    ipAddress: '192.168.1.101',
  },
  {
    id: 'LOG004',
    timestamp: '2024-12-12 16:45:20',
    user: 'admin@company.com',
    action: 'Updated Product Tax Mapping',
    module: 'Product Tax Mapping',
    details: 'Added new product category with GST 18%',
    ipAddress: '192.168.1.100',
  },
  {
    id: 'LOG005',
    timestamp: '2024-12-11 11:30:00',
    user: 'accountant@company.com',
    action: 'Calculated Payroll Tax',
    module: 'Payroll Tax Management',
    details: 'Processed payroll tax for December 2024',
    ipAddress: '192.168.1.101',
  },
];

// Compliance History
export interface ComplianceRecord {
  id: string;
  date: string;
  complianceType: string;
  description: string;
  status: 'compliant' | 'non-compliant' | 'under-review';
  filingReference?: string;
}

export const complianceHistory: ComplianceRecord[] = [
  ...months.map((month, index) => ({
    id: `COMP${(index + 1).toString().padStart(3, '0')}`,
    date: `2024-${(index + 1).toString().padStart(2, '0')}-15`,
    complianceType: 'Monthly Sales Tax Filing',
    description: `Sales tax return filed for ${month} 2024`,
    status: 'compliant' as const,
    filingReference: `FBR2024${(index + 1).toString().padStart(2, '0')}REF`,
  })),
  {
    id: 'COMP013',
    date: '2024-03-31',
    complianceType: 'Quarterly Income Tax',
    description: 'Q1 2024 income tax return filed',
    status: 'compliant',
    filingReference: 'FBR2024Q1',
  },
  {
    id: 'COMP014',
    date: '2024-06-30',
    complianceType: 'Quarterly Income Tax',
    description: 'Q2 2024 income tax return filed',
    status: 'compliant',
    filingReference: 'FBR2024Q2',
  },
  {
    id: 'COMP015',
    date: '2024-09-30',
    complianceType: 'Quarterly Income Tax',
    description: 'Q3 2024 income tax return filed',
    status: 'compliant',
    filingReference: 'FBR2024Q3',
  },
];

// Attendance Data
export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  clockIn: string;
  clockOut: string;
  status: 'present' | 'late' | 'absent' | 'leave';
  hours: number;
}

// Leave Records
export interface LeaveRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
}

export const leaveRecords: LeaveRecord[] = [
  { id: 'LV001', employeeId: 'EMP001', employeeName: 'Ahmed Khan', leaveType: 'Annual Leave', startDate: '2024-06-10', endDate: '2024-06-15', days: 6, status: 'approved', reason: 'Family vacation' },
  { id: 'LV002', employeeId: 'EMP003', employeeName: 'Hassan Raza', leaveType: 'Sick Leave', startDate: '2024-08-05', endDate: '2024-08-07', days: 3, status: 'approved', reason: 'Medical treatment' },
  { id: 'LV003', employeeId: 'EMP005', employeeName: 'Bilal Ahmed', leaveType: 'Annual Leave', startDate: '2024-09-20', endDate: '2024-09-25', days: 6, status: 'approved', reason: 'Personal work' },
  { id: 'LV004', employeeId: 'EMP008', employeeName: 'Zainab Hassan', leaveType: 'Casual Leave', startDate: '2024-12-18', endDate: '2024-12-19', days: 2, status: 'pending', reason: 'Family event' },
];

// Calculate aggregated tax data for 2024
export const calculateAnnualTaxSummary = () => {
  const totalPayrollTax = payrollRecords2024.reduce((sum, record) => sum + record.incomeTax, 0);
  const totalSalesTax = salesTaxRecords2024.reduce((sum, record) => sum + record.totalTaxCollected, 0);
  const totalEOBI = payrollRecords2024.reduce((sum, record) => sum + record.eobi, 0);
  
  return {
    totalPayrollTax: Math.round(totalPayrollTax),
    totalSalesTax: Math.round(totalSalesTax),
    totalEOBI: Math.round(totalEOBI),
    totalTaxCollected: Math.round(totalPayrollTax + totalSalesTax + totalEOBI),
    totalEmployees: employees.length,
    totalPayrollProcessed: payrollRecords2024.length,
  };
};

// Monthly aggregation function
export const getMonthlyTaxData = (month: string, year: number) => {
  const payrollData = payrollRecords2024.filter(r => r.month === month && r.year === year);
  const salesData = salesTaxRecords2024.find(r => r.month === month && r.year === year);
  
  const payrollTax = payrollData.reduce((sum, record) => sum + record.incomeTax, 0);
  const eobi = payrollData.reduce((sum, record) => sum + record.eobi, 0);
  
  return {
    month,
    year,
    payrollTax: Math.round(payrollTax),
    salesTax: salesData?.totalTaxCollected || 0,
    eobi: Math.round(eobi),
    totalTax: Math.round(payrollTax + (salesData?.totalTaxCollected || 0) + eobi),
  };
};