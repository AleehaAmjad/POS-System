import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/";

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const authAPI = {
    me: () => api.get('auth/me/'),
    register: (data) => api.post('users/register/', data),
};

/** DRF paginated list -> array */
export function unwrapResults(data) {
    if (data == null) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.results)) return data.results;
    return [];
}

export const employeeAPI = {
    getEmployees: (params) => api.get('/employees/', { params }),
    getEmployee: (id) => api.get(`/employees/${id}/`),
    createEmployee: (data) => api.post('/employees/', data),
    updateEmployee: (id, data) => api.patch(`/employees/${id}/`, data),
    deleteEmployee: (id) => api.delete(`/employees/${id}/`),
};

export const hrAPI = {
    dashboardStats: () => api.get('hr/dashboard/stats/'),
    employees: (params) => api.get('hr/employees/', { params }),
    employee: (id) => api.get(`hr/employees/${id}/`),
    createEmployee: (data) => api.post('hr/employees/', data),
    updateEmployee: (id, data) => api.patch(`hr/employees/${id}/`, data),
    deleteEmployee: (id) => api.delete(`hr/employees/${id}/`),
    branches: (params) => api.get('hr/branches/', { params }),
    departments: (params) => api.get('hr/departments/', { params }),
    createDepartment: (data) => api.post('hr/departments/', data),
    designations: (params) => api.get('hr/designations/', { params }),
    createDesignation: (data) => api.post('hr/designations/', data),
    updateDesignation: (id, data) => api.patch(`hr/designations/${id}/`, data),
    auditLogs: (params) => api.get('hr/audit-logs/', { params }),
    salaryStructures: (params) => api.get('hr/salary-structures/', { params }),
    createSalaryStructure: (data) => api.post('hr/salary-structures/', data),
    updateSalaryStructure: (id, data) => api.patch(`hr/salary-structures/${id}/`, data),
    deleteSalaryStructure: (id) => api.delete(`hr/salary-structures/${id}/`),
    shifts: (params) => api.get('hr/shifts/', { params }),
    shift: (id) => api.get(`hr/shifts/${id}/`),
    createShift: (data) => api.post('hr/shifts/', data),
    updateShift: (id, data) => api.patch(`hr/shifts/${id}/`, data),
    deleteShift: (id) => api.delete(`hr/shifts/${id}/`),
    overtimeSettings: () => api.get('hr/overtime-settings/'),
    patchOvertimeSettings: (data) => api.patch('hr/overtime-settings/', data),
    reports: () => api.get('hr/reports/'),
    generateReport: (data) => api.post('hr/reports/generate/', data),
    downloadReport: (id) =>
        api.get(`hr/reports/${id}/download/`, { responseType: 'blob' }),
};

export const taxAPI = {
    dashboardStats: () => api.get('tax/dashboard/stats/'),
    monthlyReport: (month, year) =>
        api.get('tax/monthly-report/', { params: { month: String(month), year: String(year) } }),
    complianceHistory: (year) =>
        api.get('tax/compliance-history/', { params: year != null ? { year: String(year) } : {} }),
    filings: (params) => api.get('tax/filings/', { params }),
    filing: (id) => api.get(`tax/filings/${id}/`),
    alerts: (params) => api.get('tax/alerts/', { params }),
    auditLogs: (params) => api.get('tax/audit-logs/', { params }),
    configuration: (params) => api.get('tax/configuration/', { params }),
    slabs: (params) => api.get('tax/slabs/', { params }),
    createSlab: (data) => api.post('tax/slabs/', data),
    updateSlab: (id, data) => api.patch(`tax/slabs/${id}/`, data),
    deleteSlab: (id) => api.delete(`tax/slabs/${id}/`),
    saveConfigurationBulk: (data) => api.post('tax/configuration/bulk-save/', data),
    updateAlert: (id, data) => api.patch(`tax/alerts/${id}/`, data),
};

export const taxV1API = {
    taxes: (params) => api.get('v1/tax/taxes/', { params }),
    createTax: (data) => api.post('v1/tax/taxes/', data),
    updateTax: (id, data) => api.patch(`v1/tax/taxes/${id}/`, data),
    deleteTax: (id) => api.delete(`v1/tax/taxes/${id}/`),
    productMappings: (params) => api.get('v1/tax/product-mappings/', { params }),
    createProductMapping: (data) => api.post('v1/tax/product-mappings/', data),
    updateProductMapping: (id, data) => api.patch(`v1/tax/product-mappings/${id}/`, data),
    deleteProductMapping: (id) => api.delete(`v1/tax/product-mappings/${id}/`),
    transactions: (params) => api.get('v1/tax/transactions/', { params }),
};

export const payrollAPI = {
    runs: (params) => api.get('payroll/runs/', { params }),
    payslips: (params) => api.get('payroll/payslips/', { params }),
    downloadPayslip: (id) => api.get(`payroll/payslips/${id}/download/`, { responseType: 'blob' }),
    run: (id) => api.get(`payroll/runs/${id}/`),
    draft: (month, year) => api.get('payroll/draft/', { params: { month: String(month), year: String(year) } }),
    createRun: (data) => api.post('payroll/runs/create/', data),
    submitForApproval: (id) => api.patch(`payroll/runs/${id}/submit/`, {}),
    approveRun: (id, data) => api.patch(`payroll/runs/${id}/approve/`, data),
    markPaid: (id) => api.patch(`payroll/runs/${id}/mark-paid/`, {}),
    recalculateRun: (id) => api.post(`payroll/runs/${id}/recalculate/`, {}),
};

export const attendanceAPI = {
    logs: (params) => api.get('attendance/logs/', { params }),
    createLog: (data) => api.post('attendance/logs/', data),
    updateLog: (id, data) => api.patch(`attendance/logs/${id}/`, data),
    leaveRequests: (params) => api.get('attendance/leave-requests/', { params }),
    createLeaveRequest: (data) => api.post('attendance/leave-requests/', data),
    leaveRequestAction: (id, data) => api.patch(`attendance/leave-requests/${id}/action/`, data),
    leaveTypes: () => api.get('attendance/leave-types/'),
    updateLeaveType: (id, data) => api.patch(`attendance/leave-types/${id}/`, data),
    leaveBalances: (params) => api.get('attendance/leave-balances/', { params }),
    myAttendance: (params) => api.get('attendance/my-attendance/', { params }),
    myLeaves: () => api.get('attendance/my-leaves/'),
    createMyLeave: (data) => api.post('attendance/my-leaves/', data),
    myPayslips: () => api.get('payroll/my-payslips/'),
    correctionRequests: (params) => api.get('attendance/correction-requests/', { params }),
    correctionRequestAction: (id, data) => api.patch(`attendance/correction-requests/${id}/action/`, data),
    myCorrections: () => api.get('attendance/my-corrections/'),
    createMyCorrection: (data) => api.post('attendance/my-corrections/', data),
};

export default api;
