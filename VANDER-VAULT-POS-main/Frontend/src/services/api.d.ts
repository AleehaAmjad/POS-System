import { AxiosInstance } from 'axios';

export function unwrapResults(data: unknown): any[];

export const employeeAPI: {
  getEmployees: (params?: Record<string, string | number>) => Promise<any>;
  getEmployee: (id: number) => Promise<any>;
  createEmployee: (data: unknown) => Promise<any>;
  updateEmployee: (id: number, data: unknown) => Promise<any>;
  deleteEmployee: (id: number) => Promise<any>;
};

export const hrAPI: {
  dashboardStats: () => Promise<any>;
  employees: (params?: Record<string, string | number>) => Promise<any>;
  employee: (id: number) => Promise<any>;
  createEmployee: (data: unknown) => Promise<any>;
  updateEmployee: (id: number, data: unknown) => Promise<any>;
  deleteEmployee: (id: number) => Promise<any>;
  branches: (params?: Record<string, string | number>) => Promise<any>;
  departments: (params?: Record<string, string | number>) => Promise<any>;
  designations: (params?: Record<string, string | number>) => Promise<any>;
  auditLogs: (params?: Record<string, string | number>) => Promise<any>;
  salaryStructures: (params?: Record<string, string | number>) => Promise<any>;
  createSalaryStructure: (data: unknown) => Promise<any>;
  updateSalaryStructure: (id: number, data: unknown) => Promise<any>;
  shifts: (params?: Record<string, string | number>) => Promise<any>;
  shift: (id: number) => Promise<any>;
  createShift: (data: unknown) => Promise<any>;
  updateShift: (id: number, data: unknown) => Promise<any>;
  deleteShift: (id: number) => Promise<any>;
  overtimeSettings: () => Promise<any>;
  patchOvertimeSettings: (data: unknown) => Promise<any>;
};

export const taxAPI: {
  dashboardStats: () => Promise<any>;
  monthlyReport: (month: number | string, year: number | string) => Promise<any>;
  complianceHistory: (year?: number | string) => Promise<any>;
  filings: (params?: Record<string, string | number>) => Promise<any>;
  filing: (id: number) => Promise<any>;
  alerts: (params?: Record<string, string | number>) => Promise<any>;
  auditLogs: (params?: Record<string, string | number>) => Promise<any>;
  configuration: (params?: Record<string, string | number>) => Promise<any>;
  slabs: (params?: Record<string, string | number>) => Promise<any>;
  createSlab: (data: unknown) => Promise<any>;
  updateSlab: (id: number | string, data: unknown) => Promise<any>;
};

export const taxV1API: {
  taxes: (params?: Record<string, string | number>) => Promise<any>;
  createTax: (data: unknown) => Promise<any>;
  updateTax: (id: number | string, data: unknown) => Promise<any>;
  deleteTax: (id: number | string) => Promise<any>;
  productMappings: (params?: Record<string, string | number>) => Promise<any>;
  createProductMapping: (data: unknown) => Promise<any>;
  updateProductMapping: (id: number | string, data: unknown) => Promise<any>;
  deleteProductMapping: (id: number | string) => Promise<any>;
  transactions: (params?: Record<string, string | number>) => Promise<any>;
};

export const payrollAPI: {
  runs: (params?: Record<string, string | number>) => Promise<any>;
  run: (id: number) => Promise<any>;
  draft: (month: number | string, year: number | string) => Promise<any>;
  createRun: (data: unknown) => Promise<any>;
  submitForApproval: (id: number) => Promise<any>;
  approveRun: (id: number, data: unknown) => Promise<any>;
  markPaid: (id: number) => Promise<any>;
};

export const attendanceAPI: {
  logs: (params?: Record<string, string | number>) => Promise<any>;
  createLog: (data: unknown) => Promise<any>;
  updateLog: (id: number, data: unknown) => Promise<any>;
  leaveRequests: (params?: Record<string, string | number>) => Promise<any>;
  createLeaveRequest: (data: unknown) => Promise<any>;
  leaveRequestAction: (id: number, data: unknown) => Promise<any>;
  leaveTypes: () => Promise<any>;
  updateLeaveType: (id: number, data: unknown) => Promise<any>;
  leaveBalances: (params?: Record<string, string | number>) => Promise<any>;
  myAttendance: (params?: Record<string, string | number>) => Promise<any>;
  myLeaves: () => Promise<any>;
  createMyLeave: (data: unknown) => Promise<any>;
  myPayslips: () => Promise<any>;
};

declare const api: AxiosInstance;
export default api;

export const authAPI: {
  me: () => Promise<any>;
};
