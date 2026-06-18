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
    isSetupComplete: false,
    organizationSetupComplete: false,
    jobRoleSetupComplete: false,
    compensationSetupComplete: false,
    taxSetupComplete: false,
    payrollPolicySetupComplete: false,
    currentStep: 1
};

// Organization Profile
export interface OrganizationProfile {
    id: string;
    companyName: string;
    industryType: string;
    businessCategory: 'government' | 'private' | 'retail' | 'manufacturing' | 'services' | 'sme';
    country: string;
    region: string;
    fiscalYearStart: string;
    taxAuthority: string;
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
];
