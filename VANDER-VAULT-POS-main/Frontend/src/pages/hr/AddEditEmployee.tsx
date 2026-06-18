import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Save, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { hrAPI, unwrapResults } from '@/services/api';

type BranchRow = { id: number; name: string };
type DepartmentRow = { id: number; name: string; branch: number | null; default_portal_role?: string };
type PortalRole = 'employee' | 'cashier';

function inferPortalRole(dept: DepartmentRow | undefined): PortalRole {
  if (!dept) return 'employee';
  if (dept.default_portal_role === 'cashier') return 'cashier';
  if (dept.default_portal_role === 'employee') return 'employee';
  if (/cashier/i.test(dept.name)) return 'cashier';
  return 'employee';
}
type DesignationRow = { id: number; title: string; department: number };
type EmployeeRow = { id: number; emp_code: string; full_name: string };

function formatApiErrors(data: unknown): string {
  if (data == null) return 'Request failed.';
  if (typeof data === 'string') {
    if (data.trim().toLowerCase().startsWith('<!doctype html')) {
      return 'Server error. Check the backend console for details.';
    }
    return data;
  }
  if (typeof data === 'object') {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (Array.isArray(v)) parts.push(`${k}: ${v.join(', ')}`);
      else if (typeof v === 'object' && v !== null) parts.push(`${k}: ${JSON.stringify(v)}`);
      else parts.push(`${k}: ${String(v)}`);
    }
    return parts.join('\n') || 'Request failed.';
  }
  return 'Request failed.';
}

function formatRequestFailure(reason: unknown): string {
  const err = reason as {
    response?: { status?: number; data?: unknown };
    request?: unknown;
    message?: string;
  };
  const status = err.response?.status;
  if (status === 401) return '401 unauthorized: log in again.';
  if (status === 403) return '403 forbidden: this account does not have HR API access.';
  if (status) return `${status}: ${formatApiErrors(err.response?.data)}`;
  if (err.request) return 'No response from server. Check that the backend is running on the configured API URL.';
  return err.message || 'Request failed.';
}

function dec(v: string): string {
  const n = parseFloat(v || '0');
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

export default function AddEditEmployee() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const employeePk = id ? Number(id) : NaN;

  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [designations, setDesignations] = useState<DesignationRow[]>([]);
  const [managers, setManagers] = useState<EmployeeRow[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingEmployee, setLoadingEmployee] = useState(false);
  const [saving, setSaving] = useState(false);
  const [salaryStructureId, setSalaryStructureId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    cnic: '',
    address: '',
    employeeId: '',
    designationId: '',
    jobTitle: '',
    departmentId: '',
    branchId: '',
    employmentType: 'full-time',
    joiningDate: '',
    reportingManager: '',
    basicSalary: '',
    housingAllowance: '',
    transportAllowance: '',
    otherAllowances: '',
    bankAccount: '',
    bankName: '',
  });

  const [metaMessage, setMetaMessage] = useState<string | null>(null);
  const [createPortalLogin, setCreatePortalLogin] = useState(true);
  const [portalUsername, setPortalUsername] = useState('');
  const [portalPassword, setPortalPassword] = useState('');
  const [hasPortalLogin, setHasPortalLogin] = useState(false);
  const [existingPortalUsername, setExistingPortalUsername] = useState<string | null>(null);
  const [portalRole, setPortalRole] = useState<PortalRole>('employee');

  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    setMetaMessage(null);
    const settled = await Promise.allSettled([
      hrAPI.branches({ page_size: 200 }),
      hrAPI.departments({ page_size: 500 }),
      hrAPI.designations({ page_size: 500 }),
      hrAPI.employees({ page_size: 500 }),
    ]);
    const applyBranches = () => {
      const s = settled[0];
      if (s.status === 'fulfilled') {
        const raw = unwrapResults(s.value.data) as Record<string, unknown>[];
        setBranches(
          raw.map((x) => ({
            id: Number(x.id),
            name: String(x.name ?? ''),
          }))
        );
      } else {
        setBranches([]);
      }
    };
    const applyDepartments = () => {
      const s = settled[1];
      if (s.status === 'fulfilled') {
        const raw = unwrapResults(s.value.data) as Record<string, unknown>[];
        setDepartments(
          raw.map((x) => ({
            id: Number(x.id),
            name: String(x.name ?? ''),
            branch: Number(x.branch ?? 0),
          }))
        );
      } else {
        setDepartments([]);
      }
    };
    const applyDesignations = () => {
      const s = settled[2];
      if (s.status === 'fulfilled') {
        const raw = unwrapResults(s.value.data) as Record<string, unknown>[];
        setDesignations(
          raw.map((x) => ({
            id: Number(x.id),
            title: String(x.title ?? ''),
            department: Number(x.department ?? 0),
          }))
        );
      } else {
        setDesignations([]);
      }
    };
    const applyManagers = () => {
      const s = settled[3];
      if (s.status === 'fulfilled') {
        const raw = unwrapResults(s.value.data) as Record<string, unknown>[];
        setManagers(
          raw.map((x) => ({
            id: Number(x.id),
            emp_code: String(x.emp_code ?? ''),
            full_name: String(x.full_name ?? ''),
          }))
        );
      } else {
        setManagers([]);
      }
    };
    applyBranches();
    applyDepartments();
    applyDesignations();
    applyManagers();
    const failed = settled.filter((x) => x.status === 'rejected').length;
    if (failed === 4) {
      const firstFailure = settled.find((x) => x.status === 'rejected') as
        | PromiseRejectedResult
        | undefined;
      setMetaMessage(
        `Could not load branches or job data. ${formatRequestFailure(firstFailure?.reason)}`
      );
    } else if (failed > 0) {
      const firstFailure = settled.find((x) => x.status === 'rejected') as
        | PromiseRejectedResult
        | undefined;
      setMetaMessage(`Some HR lists failed to load. ${formatRequestFailure(firstFailure?.reason)}`);
    }
    setLoadingMeta(false);
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    if (!isEdit || !Number.isFinite(employeePk)) return;
    let c = false;
    (async () => {
      setLoadingEmployee(true);
      try {
        const { data } = await hrAPI.employee(employeePk);
        if (c) return;
        const full = String(data.full_name || '');
        const parts = full.split(/\s+/);
        const firstName = parts[0] || '';
        const lastName = parts.slice(1).join(' ') || '';
        const ss = data.salary_structure as
          | {
              id?: number;
              basic_salary?: string | number;
              house_allowance?: string | number;
              transport?: string | number;
              medical?: string | number;
              other_allowances?: string | number;
            }
          | null
          | undefined;
        setSalaryStructureId(ss?.id != null ? Number(ss.id) : null);
        setHasPortalLogin(Boolean(data.has_portal_login));
        setExistingPortalUsername(data.portal_username ? String(data.portal_username) : null);
        setCreatePortalLogin(!data.has_portal_login);
        setPortalUsername(data.portal_username ? String(data.portal_username) : data.email || '');
        setFormData((prev) => ({
          ...prev,
          firstName,
          lastName,
          email: data.email || '',
          phone: data.phone || '',
          cnic: data.cnic || '',
          employeeId: data.emp_code || '',
          departmentId: data.department != null ? String(data.department) : '',
          designationId: data.designation != null ? String(data.designation) : '',
          branchId: data.branch != null ? String(data.branch) : '',
          joiningDate: data.joining_date || '',
          basicSalary: ss?.basic_salary != null ? String(ss.basic_salary) : '',
          housingAllowance: ss?.house_allowance != null ? String(ss.house_allowance) : '',
          transportAllowance: ss?.transport != null ? String(ss.transport) : '',
          otherAllowances:
            ss?.medical != null
              ? String(ss.medical)
              : ss?.other_allowances != null
                ? String(ss.other_allowances)
                : '',
        }));
      } catch {
        if (!c) alert('Could not load employee.');
      } finally {
        if (!c) setLoadingEmployee(false);
      }
    })();
    return () => {
      c = true;
    };
  }, [isEdit, employeePk]);

  const departmentsInBranch = useMemo(() => {
    if (!formData.branchId) return departments;
    const bid = Number(formData.branchId);
    return departments.filter((x) => !x.branch || Number(x.branch) === bid);
  }, [departments, formData.branchId]);

  const designationsInDepartment = useMemo(() => {
    if (!formData.departmentId) return designations;
    const did = Number(formData.departmentId);
    return designations.filter((x) => Number(x.department) === did);
  }, [designations, formData.departmentId]);

  const handleDesignationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const designationId = e.target.value;
    const desig = designations.find((d) => String(d.id) === designationId);
    setFormData((prev) => {
      const next = { ...prev, designationId };
      if (desig?.department) {
        next.departmentId = String(desig.department);
        const dept = departments.find((d) => d.id === desig.department);
        if (dept?.branch) {
          next.branchId = String(dept.branch);
        }
      }
      return next;
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => {
        const next = { ...prev, [name]: value };
        if (name === 'departmentId' && value) {
          const dept = departments.find((d) => String(d.id) === value);
          if (dept) {
            setPortalRole(inferPortalRole(dept));
          }
          if (dept?.branch) {
            next.branchId = String(dept.branch);
          }
          const currentDesig = designations.find((d) => String(d.id) === prev.designationId);
          if (!currentDesig || String(currentDesig.department) !== value) {
            const availableDesigs = designations.filter((d) => String(d.department) === value);
            next.designationId = availableDesigs.length === 1 ? String(availableDesigs[0].id) : '';
          }
        }
        if (name === 'branchId') {
          if (!value) {
            next.departmentId = '';
            next.designationId = '';
          } else {
            const currentDept = departments.find((d) => String(d.id) === prev.departmentId);
            if (currentDept?.branch && String(currentDept.branch) !== value) {
              next.departmentId = '';
              next.designationId = '';
            }
          }
        }
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingMeta || saving) return;

    const full_name = `${formData.firstName} ${formData.lastName}`.trim();
    if (!full_name) {
      alert('Enter first and last name.');
      return;
    }
    if (!formData.branchId || !formData.departmentId || !formData.designationId) {
      alert('Select branch, department, and designation.');
      return;
    }

    const wantsPortal = createPortalLogin && !hasPortalLogin;
    if (wantsPortal) {
      if (!portalPassword || portalPassword.length < 6) {
        alert('Set a portal password of at least 6 characters.');
        return;
      }
      if (!portalUsername.trim() && !formData.email.trim()) {
        alert('Enter email or a portal username for login.');
        return;
      }
    }

    const employeePayload: Record<string, unknown> = {
      emp_code: formData.employeeId.trim(),
      full_name,
      cnic: formData.cnic.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      department: Number(formData.departmentId),
      designation: Number(formData.designationId),
      branch: Number(formData.branchId),
      joining_date: formData.joiningDate,
      status: 'active' as const,
    };
    if (wantsPortal) {
      employeePayload.create_portal_login = true;
      employeePayload.portal_password = portalPassword;
      employeePayload.portal_username_input = portalUsername.trim() || formData.email.trim();
      employeePayload.portal_role = portalRole;
    }

    const salaryPayload = {
      basic_salary: dec(formData.basicSalary),
      house_allowance: dec(formData.housingAllowance),
      transport: dec(formData.transportAllowance),
      medical: dec(formData.otherAllowances),
      other_allowances: '0.00',
      provident_fund_pct: '0.00',
      eobi: '0.00',
      effective_from: formData.joiningDate,
    };

    setSaving(true);
    try {
      let empId = employeePk;
      if (isEdit) {
        await hrAPI.updateEmployee(employeePk, employeePayload);
      } else {
        const { data } = await hrAPI.createEmployee(employeePayload);
        empId = Number(data.id);
      }

      if (Number.isFinite(empId)) {
        if (isEdit && salaryStructureId != null) {
          await hrAPI.updateSalaryStructure(salaryStructureId, salaryPayload);
        } else {
          await hrAPI.createSalaryStructure({
            employee: empId,
            ...salaryPayload,
          });
        }
      }

      const loginHint = wantsPortal
        ? ` Portal login: ${portalUsername.trim() || formData.email.trim()} (${
            portalRole === 'cashier' ? 'Cashier — POS + employee portal' : 'Employee portal only'
          }). Share the password with them.`
        : hasPortalLogin && existingPortalUsername
          ? ` Portal login active: ${existingPortalUsername}`
          : '';
      alert(`Employee ${isEdit ? 'updated' : 'created'} successfully.${loginHint}`);
      navigate('/hr/employees');
    } catch (err: unknown) {
      const ax = err as { response?: { data?: unknown } };
      alert(formatApiErrors(ax.response?.data));
    } finally {
      setSaving(false);
    }
  };

  const disabledForm = loadingMeta || loadingEmployee;

  return (
    <Layout userRole="hr">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-gray-900 mb-1">{isEdit ? 'Edit Employee' : 'Add New Employee'}</h1>
          <p className="text-gray-600">Enter employee information below</p>
          {loadingMeta && <p className="text-sm text-gray-500 mt-2">Loading branches and job data…</p>}
          {metaMessage && (
            <p className="text-sm text-amber-700 mt-2 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
              {metaMessage}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Details */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-gray-900 mb-4">Personal Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-700 mb-2">First Name *</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Last Name *</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Phone *</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Gender *</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">CNIC / ID Number *</label>
                <input
                  type="text"
                  name="cnic"
                  value={formData.cnic}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  placeholder="13 digits or 00000-0000000-0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Required by payroll: 13 digits or formatted CNIC.</p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-700 mb-2">Address</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  rows={3}
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Job Details */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-gray-900 mb-4">Job Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-700 mb-2">Employee ID *</label>
                <input
                  type="text"
                  name="employeeId"
                  value={formData.employeeId}
                  onChange={handleChange}
                  required
                  disabled={disabledForm || isEdit}
                  placeholder="EMP-001"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {isEdit && <p className="text-xs text-gray-500 mt-1">Employee code cannot be changed here.</p>}
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">Branch *</label>
                <select
                  name="branchId"
                  value={formData.branchId}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Branch</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">Department *</label>
                <select
                  name="departmentId"
                  value={formData.departmentId}
                  onChange={handleChange}
                  required
                  disabled={disabledForm || !formData.branchId}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">{formData.branchId ? 'Select Department' : 'Select branch first'}</option>
                  {departmentsInBranch.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">Designation *</label>
                <select
                  name="designationId"
                  value={formData.designationId}
                  onChange={handleDesignationChange}
                  required
                  disabled={disabledForm || !formData.departmentId}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">{formData.departmentId ? 'Select Designation' : 'Select department first'}</option>
                  {designationsInDepartment.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">Job Title *</label>
                <input
                  type="text"
                  name="jobTitle"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">Employment Type *</label>
                <select
                  name="employmentType"
                  value={formData.employmentType}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="full-time">Full Time</option>
                  <option value="part-time">Part Time</option>
                  <option value="contract">Contract</option>
                  <option value="intern">Intern</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Joining Date *</label>
                <input
                  type="date"
                  name="joiningDate"
                  value={formData.joiningDate}
                  onChange={handleChange}
                  required
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Reporting Manager</label>
                <select
                  name="reportingManager"
                  value={formData.reportingManager}
                  onChange={handleChange}
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Manager</option>
                  {managers
                    .filter((m) => !isEdit || m.id !== employeePk)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.emp_code} — {m.full_name}
                      </option>
                    ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">Optional; HR record field coming soon.</p>
              </div>
            </div>
          </div>

          {/* Salary Structure */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-gray-900 mb-4">Salary Structure</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-700 mb-2">Basic Salary *</label>
                <input
                  type="number"
                  name="basicSalary"
                  value={formData.basicSalary}
                  onChange={handleChange}
                  required
                  placeholder="0"
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Housing Allowance</label>
                <input
                  type="number"
                  name="housingAllowance"
                  value={formData.housingAllowance}
                  onChange={handleChange}
                  placeholder="0"
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Transport Allowance</label>
                <input
                  type="number"
                  name="transportAllowance"
                  value={formData.transportAllowance}
                  onChange={handleChange}
                  placeholder="0"
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Other Allowances (Medical)</label>
                <input
                  type="number"
                  name="otherAllowances"
                  value={formData.otherAllowances}
                  onChange={handleChange}
                  placeholder="0"
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Bank Account Number</label>
                <input
                  type="text"
                  name="bankAccount"
                  value={formData.bankAccount}
                  onChange={handleChange}
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Bank Name</label>
                <input
                  type="text"
                  name="bankName"
                  value={formData.bankName}
                  onChange={handleChange}
                  disabled={disabledForm}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-3">
              Bank and some personal fields are collected for display; core employment and salary are saved to the server.
            </p>
          </div>

          {/* Employee portal login */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-gray-900 mb-2">Employee portal access</h2>
            <p className="text-sm text-gray-600 mb-4">
              Lets this person sign in. Choose cashier access if they work on POS as well as self-service HR.
            </p>
            {hasPortalLogin ? (
              <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                Portal login is active. Username: <strong>{existingPortalUsername}</strong>
              </p>
            ) : (
              <div className="space-y-4">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={createPortalLogin}
                    onChange={(e) => setCreatePortalLogin(e.target.checked)}
                    disabled={disabledForm}
                    className="rounded border-gray-300"
                  />
                  Create portal login when saving
                </label>
                {createPortalLogin && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-gray-700 mb-2">Portal access type</label>
                      <select
                        value={portalRole}
                        onChange={(e) => setPortalRole(e.target.value as PortalRole)}
                        disabled={disabledForm}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                      >
                        <option value="employee">Employee portal only (attendance, leave, payslips)</option>
                        <option value="cashier">Cashier — POS + employee portal</option>
                      </select>
                      <p className="text-xs text-gray-500 mt-1">
                        Cashier departments in Compensation auto-select POS access.
                      </p>
                    </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-700 mb-2">Login username</label>
                      <input
                        type="text"
                        value={portalUsername}
                        onChange={(e) => setPortalUsername(e.target.value)}
                        placeholder={formData.email || 'Usually work email'}
                        disabled={disabledForm}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                      />
                      <p className="text-xs text-gray-500 mt-1">Defaults to email if left empty.</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-700 mb-2">Temporary password *</label>
                      <input
                        type="password"
                        value={portalPassword}
                        onChange={(e) => setPortalPassword(e.target.value)}
                        minLength={6}
                        required={createPortalLogin}
                        disabled={disabledForm}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <Button type="submit" variant="primary" icon={Save} disabled={disabledForm || saving}>
              {saving ? 'Saving…' : isEdit ? 'Update Employee' : 'Create Employee'}
            </Button>
            <Button type="button" variant="secondary" icon={X} onClick={() => navigate('/hr/employees')} disabled={saving}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
