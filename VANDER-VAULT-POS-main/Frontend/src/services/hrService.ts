import apiClient from '@/api/apiClient';

export type EmployeeSummary = {
  id: string;
  name: string;
  role: string;
  department: string;
  status: string;
  email: string;
  monthly_salary?: number;
};

export type AttendanceRecord = {
  id: string;
  employee_name: string;
  date: string;
  check_in: string;
  check_out: string;
  hours: number;
  status: string;
};

function mapEmployee(e: Record<string, unknown>): EmployeeSummary {
  return {
    id: String(e.id),
    name: String(e.name ?? ''),
    role: String(e.role_label ?? ''),
    department: String(e.department ?? ''),
    status: String(e.status ?? ''),
    email: String(e.email ?? ''),
    monthly_salary: e.monthly_salary != null ? Number(e.monthly_salary) : 0,
  };
}

function mapAttendance(r: Record<string, unknown>): AttendanceRecord {
  const hours = r.hours_worked != null ? Number(r.hours_worked) : 0;
  return {
    id: String(r.id),
    employee_name: String(r.employee_name ?? ''),
    date: String(r.work_date ?? ''),
    check_in: r.check_in != null ? String(r.check_in) : '-',
    check_out: r.check_out != null ? String(r.check_out) : '-',
    hours,
    status: String(r.status ?? ''),
  };
}

export const getEmployees = async (): Promise<EmployeeSummary[]> => {
  const response = await apiClient.get('hr/employees/');
  return (response.data as Record<string, unknown>[]).map(mapEmployee);
};

export const getEmployeeById = async (id: string): Promise<EmployeeSummary> => {
  const response = await apiClient.get(`hr/employees/${id}/`);
  return mapEmployee(response.data as Record<string, unknown>);
};

export const saveEmployee = async (employee: Partial<EmployeeSummary> & { id?: string }): Promise<EmployeeSummary> => {
  const body = {
    name: employee.name,
    email: employee.email,
    role_label: employee.role,
    department: employee.department,
    status: employee.status,
    monthly_salary: employee.monthly_salary ?? 0,
  };
  if (employee.id) {
    const response = await apiClient.put(`hr/employees/${employee.id}/`, body);
    return mapEmployee(response.data as Record<string, unknown>);
  }
  const response = await apiClient.post('hr/employees/', body);
  return mapEmployee(response.data as Record<string, unknown>);
};

export const getAttendanceRecords = async (): Promise<AttendanceRecord[]> => {
  const response = await apiClient.get('hr/attendance/');
  return (response.data as Record<string, unknown>[]).map(mapAttendance);
};

export const saveAttendanceCorrection = async (record: AttendanceRecord & { id: string }): Promise<AttendanceRecord> => {
  const response = await apiClient.put(`hr/attendance/${record.id}/`, {
    work_date: record.date,
    check_in: record.check_in === '-' ? null : record.check_in,
    check_out: record.check_out === '-' ? null : record.check_out,
    status: record.status,
    hours_worked: record.hours,
  });
  return mapAttendance(response.data as Record<string, unknown>);
};
