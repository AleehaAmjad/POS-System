// Compensation Structure Templates for Industry Setup
// These provide pre-configured salary packages for different industries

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

export interface CompensationTemplateStructure extends Omit<CompensationStructure, 'id' | 'effectiveDate'> {}

export interface CompensationTemplateData {
  id: string;
  name: string;
  industry: string;
  structures: CompensationTemplateStructure[];
}

export const compensationTemplates: CompensationTemplateData[] = [
  // 1. Government/Public Sector
  {
    id: 'government',
    name: 'Government / Public Sector',
    industry: 'Government',
    structures: [
      {
        designation: 'BPS-19 Officer',
        payGrade: 'BPS-19',
        department: 'Administration',
        baseSalary: 150000,
        houseAllowance: 35000,
        transportAllowance: 15000,
        medicalAllowance: 5000,
        bonusPercentage: 0,
        performanceBonusEligible: false,
        leaveEntitlement: 30,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'BPS-18 Officer',
        payGrade: 'BPS-18',
        department: 'Administration',
        baseSalary: 120000,
        houseAllowance: 30000,
        transportAllowance: 12000,
        medicalAllowance: 3000,
        bonusPercentage: 0,
        performanceBonusEligible: false,
        leaveEntitlement: 28,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'BPS-17 Officer',
        payGrade: 'BPS-17',
        department: 'Administration',
        baseSalary: 95000,
        houseAllowance: 25000,
        transportAllowance: 8000,
        medicalAllowance: 2000,
        bonusPercentage: 0,
        performanceBonusEligible: false,
        leaveEntitlement: 25,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'BPS-16 Assistant',
        payGrade: 'BPS-16',
        department: 'Administration',
        baseSalary: 75000,
        houseAllowance: 18000,
        transportAllowance: 6000,
        medicalAllowance: 1500,
        bonusPercentage: 0,
        performanceBonusEligible: false,
        leaveEntitlement: 22,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
    ]
  },

  // 2. IT/Software Company
  {
    id: 'it-company',
    name: 'IT / Software Company',
    industry: 'Information Technology',
    structures: [
      {
        designation: 'Chief Technology Officer',
        payGrade: 'Executive',
        department: 'Engineering',
        baseSalary: 500000,
        houseAllowance: 80000,
        transportAllowance: 15000,
        medicalAllowance: 5000,
        bonusPercentage: 20,
        performanceBonusEligible: true,
        leaveEntitlement: 30,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'Engineering Manager',
        payGrade: 'Senior Management',
        department: 'Engineering',
        baseSalary: 250000,
        houseAllowance: 50000,
        transportAllowance: 8000,
        medicalAllowance: 2000,
        bonusPercentage: 15,
        performanceBonusEligible: true,
        leaveEntitlement: 26,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'Senior Software Engineer',
        payGrade: 'Senior',
        department: 'Engineering',
        baseSalary: 150000,
        houseAllowance: 30000,
        transportAllowance: 8000,
        medicalAllowance: 2000,
        bonusPercentage: 12,
        performanceBonusEligible: true,
        leaveEntitlement: 24,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
      {
        designation: 'Software Engineer',
        payGrade: 'Mid-Level',
        department: 'Engineering',
        baseSalary: 90000,
        houseAllowance: 18000,
        transportAllowance: 6000,
        medicalAllowance: 1000,
        bonusPercentage: 10,
        performanceBonusEligible: true,
        leaveEntitlement: 22,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
      {
        designation: 'Junior Developer',
        payGrade: 'Junior',
        department: 'Engineering',
        baseSalary: 50000,
        houseAllowance: 10000,
        transportAllowance: 4000,
        medicalAllowance: 1000,
        bonusPercentage: 8,
        performanceBonusEligible: true,
        leaveEntitlement: 20,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
    ]
  },

  // 3. Manufacturing/Factory
  {
    id: 'manufacturing',
    name: 'Manufacturing / Factory',
    industry: 'Manufacturing',
    structures: [
      {
        designation: 'Production Manager',
        payGrade: 'Management',
        department: 'Production',
        baseSalary: 120000,
        houseAllowance: 20000,
        transportAllowance: 8000,
        medicalAllowance: 2000,
        bonusPercentage: 10,
        performanceBonusEligible: true,
        leaveEntitlement: 24,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'Supervisor',
        payGrade: 'Skilled',
        department: 'Production',
        baseSalary: 70000,
        houseAllowance: 15000,
        transportAllowance: 4000,
        medicalAllowance: 1000,
        bonusPercentage: 8,
        performanceBonusEligible: true,
        leaveEntitlement: 22,
        overtimeEligible: true,
        overtimeRate: 2.0,
        status: 'active'
      },
      {
        designation: 'Senior Operator',
        payGrade: 'Skilled',
        department: 'Production',
        baseSalary: 50000,
        houseAllowance: 10000,
        transportAllowance: 4000,
        medicalAllowance: 1000,
        bonusPercentage: 5,
        performanceBonusEligible: true,
        leaveEntitlement: 20,
        overtimeEligible: true,
        overtimeRate: 2.0,
        status: 'active'
      },
      {
        designation: 'Machine Operator',
        payGrade: 'Semi-Skilled',
        department: 'Production',
        baseSalary: 35000,
        houseAllowance: 7000,
        transportAllowance: 2500,
        medicalAllowance: 500,
        bonusPercentage: 5,
        performanceBonusEligible: true,
        leaveEntitlement: 18,
        overtimeEligible: true,
        overtimeRate: 2.0,
        status: 'active'
      },
      {
        designation: 'Helper',
        payGrade: 'Unskilled',
        department: 'Production',
        baseSalary: 25000,
        houseAllowance: 5000,
        transportAllowance: 1500,
        medicalAllowance: 500,
        bonusPercentage: 0,
        performanceBonusEligible: false,
        leaveEntitlement: 15,
        overtimeEligible: true,
        overtimeRate: 2.0,
        status: 'active'
      },
    ]
  },

  // 4. Retail Store
  {
    id: 'retail',
    name: 'Retail / Store',
    industry: 'Retail',
    structures: [
      {
        designation: 'Store Manager',
        payGrade: 'Management',
        department: 'Store Operations',
        baseSalary: 80000,
        houseAllowance: 15000,
        transportAllowance: 4000,
        medicalAllowance: 1000,
        bonusPercentage: 10,
        performanceBonusEligible: true,
        leaveEntitlement: 24,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'Assistant Manager',
        payGrade: 'Supervisory',
        department: 'Store Operations',
        baseSalary: 55000,
        houseAllowance: 12000,
        transportAllowance: 2500,
        medicalAllowance: 500,
        bonusPercentage: 8,
        performanceBonusEligible: true,
        leaveEntitlement: 22,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
      {
        designation: 'Cashier',
        payGrade: 'Staff',
        department: 'Sales',
        baseSalary: 35000,
        houseAllowance: 6000,
        transportAllowance: 1500,
        medicalAllowance: 500,
        bonusPercentage: 5,
        performanceBonusEligible: true,
        leaveEntitlement: 20,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
      {
        designation: 'Sales Associate',
        payGrade: 'Staff',
        department: 'Sales',
        baseSalary: 32000,
        houseAllowance: 6000,
        transportAllowance: 1500,
        medicalAllowance: 500,
        bonusPercentage: 7,
        performanceBonusEligible: true,
        leaveEntitlement: 20,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
      {
        designation: 'Stock Clerk',
        payGrade: 'Staff',
        department: 'Inventory',
        baseSalary: 28000,
        houseAllowance: 5500,
        transportAllowance: 1000,
        medicalAllowance: 500,
        bonusPercentage: 0,
        performanceBonusEligible: false,
        leaveEntitlement: 18,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
    ]
  },

  // 5. Services/Consulting
  {
    id: 'services',
    name: 'Services / Consulting',
    industry: 'Professional Services',
    structures: [
      {
        designation: 'Principal Consultant',
        payGrade: 'Partner Level',
        department: 'Consulting',
        baseSalary: 400000,
        houseAllowance: 60000,
        transportAllowance: 15000,
        medicalAllowance: 5000,
        bonusPercentage: 25,
        performanceBonusEligible: true,
        leaveEntitlement: 30,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'Senior Consultant',
        payGrade: 'Senior Consultant',
        department: 'Consulting',
        baseSalary: 180000,
        houseAllowance: 35000,
        transportAllowance: 8000,
        medicalAllowance: 2000,
        bonusPercentage: 18,
        performanceBonusEligible: true,
        leaveEntitlement: 26,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'Consultant',
        payGrade: 'Consultant',
        department: 'Consulting',
        baseSalary: 100000,
        houseAllowance: 20000,
        transportAllowance: 4000,
        medicalAllowance: 1000,
        bonusPercentage: 15,
        performanceBonusEligible: true,
        leaveEntitlement: 24,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
      {
        designation: 'Associate Consultant',
        payGrade: 'Associate',
        department: 'Consulting',
        baseSalary: 60000,
        houseAllowance: 12000,
        transportAllowance: 2500,
        medicalAllowance: 500,
        bonusPercentage: 10,
        performanceBonusEligible: true,
        leaveEntitlement: 22,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
    ]
  },

  // 6. SME/Small Business
  {
    id: 'sme',
    name: 'SME / Small Business',
    industry: 'Small & Medium Enterprise',
    structures: [
      {
        designation: 'General Manager',
        payGrade: 'Management',
        department: 'Operations',
        baseSalary: 100000,
        houseAllowance: 20000,
        transportAllowance: 4000,
        medicalAllowance: 1000,
        bonusPercentage: 12,
        performanceBonusEligible: true,
        leaveEntitlement: 26,
        overtimeEligible: false,
        overtimeRate: 0,
        status: 'active'
      },
      {
        designation: 'Department Head',
        payGrade: 'Management',
        department: 'Operations',
        baseSalary: 70000,
        houseAllowance: 15000,
        transportAllowance: 2500,
        medicalAllowance: 500,
        bonusPercentage: 10,
        performanceBonusEligible: true,
        leaveEntitlement: 24,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
      {
        designation: 'Officer',
        payGrade: 'Staff',
        department: 'Operations',
        baseSalary: 45000,
        houseAllowance: 10000,
        transportAllowance: 1500,
        medicalAllowance: 500,
        bonusPercentage: 8,
        performanceBonusEligible: true,
        leaveEntitlement: 22,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
      {
        designation: 'Assistant',
        payGrade: 'Staff',
        department: 'Operations',
        baseSalary: 30000,
        houseAllowance: 6500,
        transportAllowance: 1000,
        medicalAllowance: 500,
        bonusPercentage: 5,
        performanceBonusEligible: false,
        leaveEntitlement: 20,
        overtimeEligible: true,
        overtimeRate: 1.5,
        status: 'active'
      },
    ]
  },
];

// Helper function to get template by ID
export const getCompensationTemplate = (templateId: string): CompensationTemplateData | undefined => {
  return compensationTemplates.find(t => t.id === templateId);
};

// Helper function to generate compensation structures with IDs and dates
export const generateCompensationStructuresFromTemplate = (
  templateId: string,
  effectiveDate: string = new Date().toISOString().split('T')[0]
): CompensationStructure[] => {
  const template = getCompensationTemplate(templateId);
  if (!template) return [];

  return template.structures.map((structure, index) => ({
    id: `comp-${templateId}-${index + 1}`,
    ...structure,
    effectiveDate,
  }));
};
