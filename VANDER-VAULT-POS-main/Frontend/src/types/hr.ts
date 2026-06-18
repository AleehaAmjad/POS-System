/** Shared HR UI types (templates & compensation screens). */

export interface Department {
  id: string;
  name: string;
  code: string;
  headOfDepartment?: string;
  parentDepartment?: string;
  status: 'active' | 'inactive';
}

export interface Designation {
  id: string;
  title: string;
  code: string;
  department: string;
  level: 'executive' | 'senior-management' | 'senior' | 'mid-level' | 'junior' | 'entry';
  reportsTo?: string;
  status: 'active' | 'inactive';
}

export interface PayGrade {
  id: string;
  grade: string;
  description: string;
  minSalary: number;
  maxSalary: number;
  status: 'active' | 'inactive';
}

export interface CompensationStructure {
  id: string;
  employeeId?: number;
  designationId?: number;
  isTemplate?: boolean;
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
