// Industry Templates for Quick Setup
// Users can choose a template or start from scratch

export type Department = { name: string; code: string; status: string };
export type Designation = {
  title: string;
  code: string;
  department: string;
  level: string;
  status: string;
  reportsTo?: string;
};
export type PayGrade = { grade: string; description: string; minSalary: number; maxSalary: number; status: string };

export interface IndustryTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  departments: Omit<Department, 'id'>[];
  designations: Omit<Designation, 'id'>[];
  payGrades: Omit<PayGrade, 'id'>[];
}

export const industryTemplates: IndustryTemplate[] = [
  // 1. Government/Public Sector Template
  {
    id: 'government',
    name: 'Government / Public Sector',
    description: 'BPS scales and government hierarchy',
    icon: '🏛️',
    departments: [
      { name: 'Administration', code: 'ADM', status: 'active' },
      { name: 'Finance', code: 'FIN', status: 'active' },
      { name: 'Operations', code: 'OPS', status: 'active' },
      { name: 'HR', code: 'HR', status: 'active' },
    ],
    designations: [
      { title: 'BPS-17 Officer', code: 'BPS17', department: 'Administration', level: 'senior', status: 'active' },
      { title: 'BPS-18 Officer', code: 'BPS18', department: 'Administration', level: 'senior-management', reportsTo: 'BPS-19 Officer', status: 'active' },
      { title: 'BPS-19 Officer', code: 'BPS19', department: 'Administration', level: 'executive', status: 'active' },
      { title: 'BPS-16 Assistant', code: 'BPS16', department: 'Administration', level: 'mid-level', reportsTo: 'BPS-17 Officer', status: 'active' },
      { title: 'BPS-15 Clerk', code: 'BPS15', department: 'Administration', level: 'junior', reportsTo: 'BPS-16 Assistant', status: 'active' },
    ],
    payGrades: [
      { grade: 'BPS-19', description: 'Scale 19 Officers', minSalary: 140000, maxSalary: 180000, status: 'active' },
      { grade: 'BPS-18', description: 'Scale 18 Officers', minSalary: 120000, maxSalary: 150000, status: 'active' },
      { grade: 'BPS-17', description: 'Scale 17 Officers', minSalary: 95000, maxSalary: 120000, status: 'active' },
      { grade: 'BPS-16', description: 'Scale 16 Assistants', minSalary: 75000, maxSalary: 95000, status: 'active' },
      { grade: 'BPS-15', description: 'Scale 15 Clerks', minSalary: 60000, maxSalary: 80000, status: 'active' },
    ]
  },

  // 2. Private Company (IT/Software House) Template
  {
    id: 'it-company',
    name: 'IT / Software Company',
    description: 'Tech roles and corporate structure',
    icon: '💻',
    departments: [
      { name: 'Management', code: 'MGMT', status: 'active' },
      { name: 'Engineering', code: 'ENG', status: 'active' },
      { name: 'Product', code: 'PROD', status: 'active' },
      { name: 'Sales & Marketing', code: 'MKT', status: 'active' },
      { name: 'HR & Admin', code: 'HR', status: 'active' },
      { name: 'Finance', code: 'FIN', status: 'active' },
    ],
    designations: [
      { title: 'CEO', code: 'CEO', department: 'Management', level: 'executive', status: 'active' },
      { title: 'CTO', code: 'CTO', department: 'Engineering', level: 'executive', reportsTo: 'CEO', status: 'active' },
      { title: 'Engineering Manager', code: 'EM', department: 'Engineering', level: 'senior-management', reportsTo: 'CTO', status: 'active' },
      { title: 'Tech Lead', code: 'TL', department: 'Engineering', level: 'senior-management', reportsTo: 'Engineering Manager', status: 'active' },
      { title: 'Senior Developer', code: 'SD', department: 'Engineering', level: 'senior', reportsTo: 'Tech Lead', status: 'active' },
      { title: 'Software Engineer', code: 'SE', department: 'Engineering', level: 'mid-level', reportsTo: 'Senior Developer', status: 'active' },
      { title: 'Junior Developer', code: 'JD', department: 'Engineering', level: 'junior', reportsTo: 'Software Engineer', status: 'active' },
      { title: 'Product Manager', code: 'PM', department: 'Product', level: 'senior-management', status: 'active' },
      { title: 'Sales Manager', code: 'SM', department: 'Sales & Marketing', level: 'senior-management', status: 'active' },
    ],
    payGrades: [
      { grade: 'Executive', description: 'C-Level Executives', minSalary: 400000, maxSalary: 1000000, status: 'active' },
      { grade: 'Senior Management', description: 'Managers & Leads', minSalary: 150000, maxSalary: 300000, status: 'active' },
      { grade: 'Senior', description: 'Senior Professionals', minSalary: 100000, maxSalary: 200000, status: 'active' },
      { grade: 'Mid-Level', description: 'Mid-Level Professionals', minSalary: 60000, maxSalary: 120000, status: 'active' },
      { grade: 'Junior', description: 'Junior Professionals', minSalary: 40000, maxSalary: 80000, status: 'active' },
    ]
  },

  // 3. Manufacturing/Factory Template
  {
    id: 'manufacturing',
    name: 'Manufacturing / Factory',
    description: 'Production roles and factory structure',
    icon: '🏭',
    departments: [
      { name: 'Production', code: 'PROD', status: 'active' },
      { name: 'Quality Control', code: 'QC', status: 'active' },
      { name: 'Maintenance', code: 'MAINT', status: 'active' },
      { name: 'Logistics', code: 'LOG', status: 'active' },
      { name: 'Administration', code: 'ADMIN', status: 'active' },
    ],
    designations: [
      { title: 'Factory Manager', code: 'FM', department: 'Administration', level: 'executive', status: 'active' },
      { title: 'Production Manager', code: 'PM', department: 'Production', level: 'senior-management', reportsTo: 'Factory Manager', status: 'active' },
      { title: 'Supervisor', code: 'SUP', department: 'Production', level: 'mid-level', reportsTo: 'Production Manager', status: 'active' },
      { title: 'Senior Operator', code: 'SOP', department: 'Production', level: 'mid-level', reportsTo: 'Supervisor', status: 'active' },
      { title: 'Machine Operator', code: 'OP', department: 'Production', level: 'junior', reportsTo: 'Supervisor', status: 'active' },
      { title: 'Technician', code: 'TECH', department: 'Maintenance', level: 'mid-level', status: 'active' },
      { title: 'Helper', code: 'HLP', department: 'Production', level: 'entry', reportsTo: 'Machine Operator', status: 'active' },
      { title: 'QC Inspector', code: 'QCI', department: 'Quality Control', level: 'mid-level', status: 'active' },
    ],
    payGrades: [
      { grade: 'Management', description: 'Factory Management', minSalary: 150000, maxSalary: 300000, status: 'active' },
      { grade: 'Skilled', description: 'Skilled Workers', minSalary: 60000, maxSalary: 100000, status: 'active' },
      { grade: 'Semi-Skilled', description: 'Semi-Skilled Workers', minSalary: 40000, maxSalary: 70000, status: 'active' },
      { grade: 'Unskilled', description: 'Unskilled Workers', minSalary: 25000, maxSalary: 45000, status: 'active' },
    ]
  },

  // 4. Retail Store Template
  {
    id: 'retail',
    name: 'Retail Store / Chain',
    description: 'Store management and retail staff',
    icon: '🏪',
    departments: [
      { name: 'Store Operations', code: 'STORE', status: 'active' },
      { name: 'Sales', code: 'SALES', status: 'active' },
      { name: 'Inventory', code: 'INV', status: 'active' },
      { name: 'Customer Service', code: 'CS', status: 'active' },
    ],
    designations: [
      { title: 'Store Manager', code: 'MGR', department: 'Store Operations', level: 'senior-management', status: 'active' },
      { title: 'Assistant Manager', code: 'AMGR', department: 'Store Operations', level: 'mid-level', reportsTo: 'Store Manager', status: 'active' },
      { title: 'Shift Supervisor', code: 'SUP', department: 'Store Operations', level: 'mid-level', reportsTo: 'Assistant Manager', status: 'active' },
      { title: 'Cashier', code: 'CASH', department: 'Sales', level: 'junior', reportsTo: 'Shift Supervisor', status: 'active' },
      { title: 'Sales Associate', code: 'SA', department: 'Sales', level: 'junior', reportsTo: 'Shift Supervisor', status: 'active' },
      { title: 'Stock Clerk', code: 'SC', department: 'Inventory', level: 'entry', status: 'active' },
      { title: 'Customer Service Rep', code: 'CSR', department: 'Customer Service', level: 'junior', status: 'active' },
    ],
    payGrades: [
      { grade: 'Management', description: 'Store Management', minSalary: 80000, maxSalary: 150000, status: 'active' },
      { grade: 'Supervisory', description: 'Supervisors', minSalary: 50000, maxSalary: 80000, status: 'active' },
      { grade: 'Staff', description: 'Store Staff', minSalary: 30000, maxSalary: 55000, status: 'active' },
    ]
  },

  // 5. Services/Consulting Company Template
  {
    id: 'services',
    name: 'Services / Consulting',
    description: 'Professional services structure',
    icon: '💼',
    departments: [
      { name: 'Management', code: 'MGMT', status: 'active' },
      { name: 'Consulting', code: 'CONS', status: 'active' },
      { name: 'Business Development', code: 'BD', status: 'active' },
      { name: 'Operations', code: 'OPS', status: 'active' },
      { name: 'Support', code: 'SUP', status: 'active' },
    ],
    designations: [
      { title: 'Managing Director', code: 'MD', department: 'Management', level: 'executive', status: 'active' },
      { title: 'Partner', code: 'PTR', department: 'Management', level: 'executive', reportsTo: 'Managing Director', status: 'active' },
      { title: 'Senior Consultant', code: 'SC', department: 'Consulting', level: 'senior', reportsTo: 'Partner', status: 'active' },
      { title: 'Consultant', code: 'CON', department: 'Consulting', level: 'mid-level', reportsTo: 'Senior Consultant', status: 'active' },
      { title: 'Associate Consultant', code: 'AC', department: 'Consulting', level: 'junior', reportsTo: 'Consultant', status: 'active' },
      { title: 'Business Development Manager', code: 'BDM', department: 'Business Development', level: 'senior-management', status: 'active' },
      { title: 'Project Manager', code: 'PM', department: 'Operations', level: 'senior-management', status: 'active' },
    ],
    payGrades: [
      { grade: 'Partner Level', description: 'Partners & Directors', minSalary: 500000, maxSalary: 1500000, status: 'active' },
      { grade: 'Senior Consultant', description: 'Senior Consultants', minSalary: 150000, maxSalary: 350000, status: 'active' },
      { grade: 'Consultant', description: 'Mid-Level Consultants', minSalary: 80000, maxSalary: 180000, status: 'active' },
      { grade: 'Associate', description: 'Junior Consultants', minSalary: 50000, maxSalary: 100000, status: 'active' },
    ]
  },

  // 6. SME/Small Business Template
  {
    id: 'sme',
    name: 'SME / Small Business',
    description: 'Simple structure for small teams',
    icon: '🏢',
    departments: [
      { name: 'Management', code: 'MGMT', status: 'active' },
      { name: 'Operations', code: 'OPS', status: 'active' },
      { name: 'Sales', code: 'SALES', status: 'active' },
    ],
    designations: [
      { title: 'Owner / Director', code: 'OWN', department: 'Management', level: 'executive', status: 'active' },
      { title: 'Manager', code: 'MGR', department: 'Operations', level: 'senior-management', reportsTo: 'Owner / Director', status: 'active' },
      { title: 'Executive', code: 'EXE', department: 'Operations', level: 'mid-level', reportsTo: 'Manager', status: 'active' },
      { title: 'Assistant', code: 'AST', department: 'Operations', level: 'junior', reportsTo: 'Executive', status: 'active' },
    ],
    payGrades: [
      { grade: 'Owner/Director', description: 'Business Owner', minSalary: 200000, maxSalary: 500000, status: 'active' },
      { grade: 'Management', description: 'Managers', minSalary: 80000, maxSalary: 150000, status: 'active' },
      { grade: 'Staff', description: 'General Staff', minSalary: 35000, maxSalary: 80000, status: 'active' },
    ]
  },
];

// Blank template - for users who want to start from scratch
export const blankTemplate: IndustryTemplate = {
  id: 'blank',
  name: 'Start from Scratch',
  description: 'Create your own custom structure',
  icon: '📋',
  departments: [],
  designations: [],
  payGrades: [],
};
