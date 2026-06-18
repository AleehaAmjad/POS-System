import { Button } from '@/components/common/Button';
import { Table } from '@/components/common/Table';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Plus, Search, Edit, Trash2, DollarSign, Info } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router';
import type { CompensationStructure as CompensationStructureType } from '@/types/hr';
import { hrAPI, unwrapResults } from '@/services/api';
import { getCompensationTemplate, generateCompensationStructuresFromTemplate } from '@/constants/compensationTemplates';

type EmployeeOption = {
  id: number;
  name: string;
  empCode: string;
  department: string;
  designation: string;
};

type DepartmentRow = { id: number; name: string; branch?: number | null; default_portal_role?: string };
type BranchRow = { id: number; name: string };
type DesignationRow = { id: number; title: string; department: number | null; compensation_defaults?: Record<string, unknown> };

type AssignmentMode = 'designation' | 'employee';

function defaultsFromPayload(payload: Record<string, unknown> | undefined): Partial<CompensationStructureType> {
  if (!payload || !Object.keys(payload).length) return {};
  return {
    payGrade: String(payload.payGrade ?? ''),
    baseSalary: Number(payload.baseSalary ?? 0),
    houseAllowance: Number(payload.houseAllowance ?? 0),
    transportAllowance: Number(payload.transportAllowance ?? 0),
    medicalAllowance: Number(payload.medicalAllowance ?? 0),
    bonusPercentage: Number(payload.bonusPercentage ?? 0),
    performanceBonusEligible: Boolean(payload.performanceBonusEligible ?? true),
    leaveEntitlement: Number(payload.leaveEntitlement ?? 20),
    overtimeEligible: Boolean(payload.overtimeEligible ?? false),
    overtimeRate: Number(payload.overtimeRate ?? 0),
    effectiveDate: String(payload.effectiveDate ?? '').slice(0, 10),
    status: (payload.status as 'active' | 'inactive') ?? 'active',
  };
}

function toDefaultsPayload(formData: Partial<CompensationStructureType>) {
  return {
    payGrade: formData.payGrade ?? '',
    baseSalary: formData.baseSalary ?? 0,
    houseAllowance: formData.houseAllowance ?? 0,
    transportAllowance: formData.transportAllowance ?? 0,
    medicalAllowance: formData.medicalAllowance ?? 0,
    bonusPercentage: formData.bonusPercentage ?? 0,
    performanceBonusEligible: formData.performanceBonusEligible ?? true,
    leaveEntitlement: formData.leaveEntitlement ?? 20,
    overtimeEligible: formData.overtimeEligible ?? false,
    overtimeRate: formData.overtimeRate ?? 0,
    effectiveDate: formData.effectiveDate || new Date().toISOString().slice(0, 10),
    status: formData.status ?? 'active',
  };
}

export default function CompensationStructure() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingStructure, setEditingStructure] = useState<CompensationStructureType | null>(null);
  const [structures, setStructures] = useState<CompensationStructureType[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<EmployeeOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [newDepartmentBranchId, setNewDepartmentBranchId] = useState('');
  const [designationRows, setDesignationRows] = useState<DesignationRow[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('');
  const [selectedDesignationId, setSelectedDesignationId] = useState('');
  const [newDesignationTitle, setNewDesignationTitle] = useState('');
  const [newDepartmentName, setNewDepartmentName] = useState('');
  const [newDepartmentPosAccess, setNewDepartmentPosAccess] = useState(false);
  const [assignmentMode, setAssignmentMode] = useState<AssignmentMode>('designation');
  const [isSetupMode, setIsSetupMode] = useState(false);
  
  const [formData, setFormData] = useState<Partial<CompensationStructureType>>({
    designation: '',
    payGrade: '',
    department: '',
    baseSalary: 0,
    houseAllowance: 0,
    transportAllowance: 0,
    medicalAllowance: 0,
    bonusPercentage: 0,
    performanceBonusEligible: true,
    leaveEntitlement: 20,
    overtimeEligible: false,
    overtimeRate: 0,
    effectiveDate: '',
    status: 'active'
  });

  const loadLiveStructures = useCallback(async () => {
    try {
      const [ssRes, emRes, deptRes, desigRes, branchRes] = await Promise.all([
        hrAPI.salaryStructures({ page_size: 500 }),
        hrAPI.employees({ page_size: 500 }),
        hrAPI.departments({ page_size: 500 }),
        hrAPI.designations({ page_size: 500 }),
        hrAPI.branches({ page_size: 200 }),
      ]);
      const ssRows = unwrapResults(ssRes.data) as Record<string, unknown>[];
      const emRows = unwrapResults(emRes.data) as Record<string, unknown>[];
      const deptList = unwrapResults(deptRes.data) as DepartmentRow[];
      const desigList = unwrapResults(desigRes.data) as DesignationRow[];
      const branchList = unwrapResults(branchRes.data) as BranchRow[];
      setDepartments(deptList);
      setDesignationRows(desigList);
      setBranches(branchList);
      setNewDepartmentBranchId((prev) => prev || (branchList[0] ? String(branchList[0].id) : ''));

      const options: EmployeeOption[] = emRows.map((e) => ({
        id: Number(e.id),
        name: String(e.full_name ?? ''),
        empCode: String(e.emp_code ?? ''),
        department: String(e.department_name ?? e.department ?? ''),
        designation: String(e.designation_name ?? e.designation ?? ''),
      }));
      setEmployeeOptions(options);
      const empById = new Map<number, EmployeeOption>();
      options.forEach((employee) => empById.set(employee.id, employee));
      const deptById = new Map(deptList.map((d) => [d.id, d.name]));

      const mapped: CompensationStructureType[] = ssRows.map((s) => {
        const empId = Number(s.employee);
        const emp = empById.get(empId);
        const eff = String(s.effective_from ?? '').slice(0, 10);
        return {
          id: String(s.id),
          employeeId: empId,
          isTemplate: false,
          designation: emp?.designation || '-',
          payGrade: emp ? `${emp.empCode} — ${emp.name}` : '—',
          department: emp?.department || '—',
          baseSalary: Number(s.basic_salary ?? 0),
          houseAllowance: Number(s.house_allowance ?? 0),
          transportAllowance: Number(s.transport ?? 0),
          medicalAllowance: Number(s.medical ?? 0),
          bonusPercentage: 0,
          performanceBonusEligible: true,
          leaveEntitlement: 20,
          overtimeEligible: false,
          overtimeRate: 0,
          effectiveDate: eff || new Date().toISOString().slice(0, 10),
          status: 'active',
        } as CompensationStructureType;
      });

      const assignedDesigIds = new Set(
        emRows.map((e) => Number(e.designation)).filter((id) => !Number.isNaN(id) && id > 0)
      );
      for (const d of desigList) {
        const defs = d.compensation_defaults;
        if (!defs || !Object.keys(defs).length) continue;
        const hasEmployeeStructure = mapped.some(
          (m) => !m.isTemplate && m.designation === d.title && m.department === (deptById.get(d.department ?? 0) ?? '—')
        );
        if (hasEmployeeStructure && assignedDesigIds.has(d.id)) continue;
        mapped.push({
          id: `desig-${d.id}`,
          designationId: d.id,
          isTemplate: true,
          designation: d.title,
          department: deptById.get(d.department ?? 0) ?? '—',
          payGrade: String(defs.payGrade ?? '—'),
          ...defaultsFromPayload(defs),
          baseSalary: Number(defs.baseSalary ?? 0),
          houseAllowance: Number(defs.houseAllowance ?? 0),
          transportAllowance: Number(defs.transportAllowance ?? 0),
          medicalAllowance: Number(defs.medicalAllowance ?? 0),
        } as CompensationStructureType);
      }

      setStructures(mapped);
    } catch {
      setStructures([]);
      setEmployeeOptions([]);
      setDepartments([]);
      setDesignationRows([]);
    }
  }, []);

  // Load template data if coming from setup wizard
  useEffect(() => {
    const setupMode = searchParams.get('setup') === 'true';
    const templateId = searchParams.get('template');
    const mode = searchParams.get('mode');
    
    setIsSetupMode(setupMode);

    if (templateId && templateId !== 'scratch') {
      // Load template structures
      const templateStructures = generateCompensationStructuresFromTemplate(templateId);
      setStructures(templateStructures);
    } else if (mode === 'scratch') {
      // Start with empty structures
      setStructures([]);
    } else {
      loadLiveStructures();
    }
  }, [searchParams, loadLiveStructures]);

  // Filter structures based on search query
  const filteredStructures = structures.filter(structure =>
    structure.designation.toLowerCase().includes(searchQuery.toLowerCase()) ||
    structure.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
    structure.payGrade.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenModal = (structure?: CompensationStructureType) => {
    setNewDesignationTitle('');
    setNewDepartmentName('');
    if (structure) {
      setEditingStructure(structure);
      setFormData(structure);
      if (structure.isTemplate || String(structure.id).startsWith('desig-')) {
        setAssignmentMode('designation');
        const desigId = structure.designationId ?? Number(String(structure.id).replace('desig-', ''));
        setSelectedDesignationId(String(desigId));
        const des = designationRows.find((d) => d.id === desigId);
        setSelectedDepartmentId(des?.department ? String(des.department) : '');
        setSelectedEmployeeId('');
      } else {
        setAssignmentMode('employee');
        setSelectedEmployeeId(structure.employeeId ? String(structure.employeeId) : '');
        const emp = employeeOptions.find((e) => e.id === structure.employeeId);
        if (emp) {
          const des = designationRows.find((d) => d.title === emp.designation);
          setSelectedDesignationId(des ? String(des.id) : '');
          const dept = departments.find((d) => d.name === emp.department);
          setSelectedDepartmentId(dept ? String(dept.id) : '');
        }
      }
    } else {
      setEditingStructure(null);
      setAssignmentMode('designation');
      setSelectedEmployeeId('');
      setSelectedDepartmentId('');
      setSelectedDesignationId('');
      setFormData({
        designation: '',
        payGrade: '',
        department: '',
        baseSalary: 0,
        houseAllowance: 0,
        transportAllowance: 0,
        medicalAllowance: 0,
        bonusPercentage: 0,
        performanceBonusEligible: true,
        leaveEntitlement: 20,
        overtimeEligible: false,
        overtimeRate: 0,
        effectiveDate: new Date().toISOString().slice(0, 10),
        status: 'active',
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingStructure(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      setFormData(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const resolveDepartmentId = async (): Promise<number | null> => {
    if (newDepartmentName.trim()) {
      const branchId =
        newDepartmentBranchId ||
        selectedDepartmentId
          ? String(departments.find((d) => String(d.id) === selectedDepartmentId)?.branch ?? '')
          : '';
      const payload: { name: string; branch?: number; default_portal_role?: string } = {
        name: newDepartmentName.trim(),
      };
      if (branchId) payload.branch = Number(branchId);
      else if (branches[0]?.id) payload.branch = branches[0].id;
      if (newDepartmentPosAccess || /cashier/i.test(newDepartmentName)) {
        payload.default_portal_role = 'cashier';
      }
      const { data } = await hrAPI.createDepartment(payload);
      return Number(data.id);
    }
    if (selectedDepartmentId) return Number(selectedDepartmentId);
    const match = departments.find((d) => d.name === formData.department);
    return match?.id ?? null;
  };

  const resolveDesignationId = async (departmentId: number | null): Promise<number | null> => {
    if (newDesignationTitle.trim()) {
      const { data } = await hrAPI.createDesignation({
        title: newDesignationTitle.trim(),
        department: departmentId,
        compensation_defaults: toDefaultsPayload(formData),
      });
      return Number(data.id);
    }
    if (selectedDesignationId) return Number(selectedDesignationId);
    const match = designationRows.find((d) => d.title === formData.designation);
    return match?.id ?? null;
  };

  const saveSalaryForEmployee = async (empId: number) => {
    const payload = {
      basic_salary: String(formData.baseSalary ?? 0),
      house_allowance: String(formData.houseAllowance ?? 0),
      transport: String(formData.transportAllowance ?? 0),
      medical: String(formData.medicalAllowance ?? 0),
      other_allowances: '0.00',
      provident_fund_pct: '0.00',
      eobi: '0.00',
      effective_from: formData.effectiveDate || new Date().toISOString().slice(0, 10),
    };
    const existing = structures.find((s) => s.employeeId === empId && !s.isTemplate);
    if (existing?.id && !existing.id.startsWith('desig-')) {
      await hrAPI.updateSalaryStructure(Number(existing.id), { employee: empId, ...payload });
    } else {
      await hrAPI.createSalaryStructure({ employee: empId, ...payload });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isTemplateEdit = editingStructure?.isTemplate || String(editingStructure?.id ?? '').startsWith('desig-');

      if (isTemplateEdit || assignmentMode === 'designation') {
        const departmentId = await resolveDepartmentId();
        if (!departmentId && !formData.department) {
          alert('Select or enter a department.');
          return;
        }
        const designationId = await resolveDesignationId(departmentId);
        if (!designationId && !formData.designation) {
          alert('Select or enter a designation / position title.');
          return;
        }
        const title =
          newDesignationTitle.trim() ||
          designationRows.find((d) => d.id === designationId)?.title ||
          formData.designation;
        await hrAPI.updateDesignation(designationId!, {
          title,
          department: departmentId,
          compensation_defaults: toDefaultsPayload(formData),
        });

        if (selectedEmployeeId) {
          await saveSalaryForEmployee(Number(selectedEmployeeId));
        }
      } else if (editingStructure?.id && !editingStructure.isTemplate) {
        await hrAPI.updateSalaryStructure(Number(editingStructure.id), {
          basic_salary: String(formData.baseSalary ?? 0),
          house_allowance: String(formData.houseAllowance ?? 0),
          transport: String(formData.transportAllowance ?? 0),
          medical: String(formData.medicalAllowance ?? 0),
          other_allowances: '0.00',
          provident_fund_pct: '0.00',
          eobi: '0.00',
          effective_from: formData.effectiveDate || new Date().toISOString().slice(0, 10),
        });
      } else {
        if (!selectedEmployeeId) {
          alert('Select an employee, or switch to "By designation" to save a position package without an employee.');
          return;
        }
        await saveSalaryForEmployee(Number(selectedEmployeeId));
      }

      alert(`Compensation structure ${editingStructure ? 'updated' : 'created'} successfully.`);
      handleCloseModal();
      await loadLiveStructures();
    } catch (err: unknown) {
      const e = err as { response?: { data?: unknown } };
      alert(`Save failed. ${JSON.stringify(e.response?.data ?? 'Check HR permissions.')}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this compensation structure?')) return;
    try {
      if (id.startsWith('desig-')) {
        const desigId = Number(id.replace('desig-', ''));
        await hrAPI.updateDesignation(desigId, { compensation_defaults: {} });
      } else {
        await hrAPI.deleteSalaryStructure(Number(id));
      }
      alert('Compensation structure deleted successfully!');
      await loadLiveStructures();
    } catch {
      alert('Could not delete compensation structure. Check HR permissions.');
    }
  };

  const columns = [
    { 
      header: 'Designation',
      accessor: 'designation', 
      cell: (value: string, row: CompensationStructureType) => (
        <div>
          <div className="text-gray-900">{value}</div>
          <div className="text-xs text-gray-500">{row.payGrade}</div>
        </div>
      )
    },
    { header: 'Department', accessor: 'department' },
    { 
      header: 'Base Salary',
      accessor: 'baseSalary', 
      cell: (value: number) => `PKR ${value.toLocaleString()}`
    },
    { 
      header: 'Total Allowances',
      accessor: 'allowances', 
      cell: (_: any, row: CompensationStructureType) => {
        const total = row.houseAllowance + row.transportAllowance + row.medicalAllowance;
        return `PKR ${total.toLocaleString()}`;
      }
    },
    { 
      header: 'Bonus %',
      accessor: 'bonusPercentage', 
      cell: (value: number) => `${value}%`
    },
    { 
      header: 'Leaves',
      accessor: 'leaveEntitlement', 
      cell: (value: number) => `${value} days`
    },
    { 
      header: 'Status',
      accessor: 'status', 
      cell: (value: string, row: CompensationStructureType) => (
        <div className="flex flex-col gap-1">
          <Badge variant={value === 'active' ? 'success' : 'secondary'}>{value}</Badge>
          {row.isTemplate && (
            <Badge variant="secondary" className="text-xs w-fit">
              Position package
            </Badge>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      accessor: 'actions',
      cell: (_: any, row: CompensationStructureType) => (
        <div className="flex gap-2">
          <button
            onClick={() => handleOpenModal(row)}
            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
            title="Edit"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="p-1 text-red-600 hover:bg-red-50 rounded"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6">
        {/* Setup Mode Banner */}
        {isSetupMode && (
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-blue-900 mb-1">
                  Setup Mode: Configure Your Compensation Structures
                </h3>
                <p className="text-sm text-blue-700 mb-2">
                  {structures.length > 0 
                    ? `You have ${structures.length} compensation structure(s) loaded. You can edit them, add more, or delete unwanted ones.`
                    : "You're starting from scratch. Click '+ Add Structure' to create your first compensation package."}
                </p>
                <p className="text-xs text-blue-600">
                  💡 Tip: These structures will auto-fill salary fields when adding new employees.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-gray-900 mb-1">Compensation Structure</h1>
            <p className="text-gray-600">Manage designation-based salary structures and benefits</p>
          </div>
          <Button onClick={() => handleOpenModal()}>
            <Plus className="w-4 h-4 mr-2" />
            Add Structure
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Total Structures</p>
                <p className="text-gray-900">{structures.length}</p>
              </div>
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Active Structures</p>
                <p className="text-gray-900">{structures.filter(s => s.status === 'active').length}</p>
              </div>
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Avg Base Salary</p>
                <p className="text-gray-900">
                  PKR {Math.round(structures.reduce((sum, s) => sum + s.baseSalary, 0) / structures.length).toLocaleString()}
                </p>
              </div>
              <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Departments</p>
                <p className="text-gray-900">{new Set(structures.map(s => s.department)).size}</p>
              </div>
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by designation, department, or pay grade..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {filteredStructures.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                <DollarSign className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-gray-900 mb-2">No Compensation Structures Found</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                {searchQuery 
                  ? `No structures match "${searchQuery}". Try a different search term.`
                  : "Get started by creating your first compensation structure. Define salary packages, allowances, and benefits for different designations."}
              </p>
              {!searchQuery && (
                <Button onClick={() => handleOpenModal()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Structure
                </Button>
              )}
            </div>
          ) : (
            <Table columns={columns} data={filteredStructures} />
          )}
        </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <Modal
          isOpen={showModal}
          onClose={handleCloseModal}
          size="xl"
          title={editingStructure ? 'Edit Compensation Structure' : 'Add Compensation Structure'}
          footer={
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={handleCloseModal} type="button">
                Cancel
              </Button>
              <Button type="submit" form="compensation-structure-form">
                {editingStructure ? 'Update' : 'Create'} Structure
              </Button>
            </div>
          }
        >
          <form id="compensation-structure-form" onSubmit={handleSubmit} className="space-y-5 max-w-full">
            {!editingStructure?.isTemplate && !String(editingStructure?.id ?? '').startsWith('desig-') && (
              <div className="flex rounded-lg border border-gray-200 p-1 bg-gray-50 mb-3">
                <button type="button" className={`flex-1 py-2 text-sm rounded-md ${assignmentMode === 'designation' ? 'bg-white shadow text-blue-700 font-medium' : 'text-gray-600'}`} onClick={() => setAssignmentMode('designation')}>By position</button>
                <button type="button" className={`flex-1 py-2 text-sm rounded-md ${assignmentMode === 'employee' ? 'bg-white shadow text-blue-700 font-medium' : 'text-gray-600'}`} onClick={() => setAssignmentMode('employee')}>By employee</button>
              </div>
            )}
            {(assignmentMode === 'designation' || editingStructure?.isTemplate) && (
              <div className="p-3 mb-3 bg-blue-50 border border-blue-100 rounded-lg space-y-2 text-sm">
                <p className="text-blue-800 text-xs">Pick or type department and position. Employee is optional below.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select value={selectedDepartmentId} onChange={(e) => { setSelectedDepartmentId(e.target.value); setNewDepartmentName(''); const d = departments.find((x) => String(x.id) === e.target.value); if (d) setFormData((p) => ({ ...p, department: d.name })); }} className="border rounded px-2 py-1.5">
                    <option value="">Department</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <input
                    placeholder="New department (e.g. Cashier)"
                    value={newDepartmentName}
                    onChange={(e) => {
                      const name = e.target.value;
                      setNewDepartmentName(name);
                      setSelectedDepartmentId('');
                      if (/cashier/i.test(name)) setNewDepartmentPosAccess(true);
                    }}
                    className="border rounded px-2 py-1.5"
                  />
                  {newDepartmentName.trim() && branches.length > 0 && (
                    <select
                      value={newDepartmentBranchId}
                      onChange={(e) => setNewDepartmentBranchId(e.target.value)}
                      className="w-full mt-2 border rounded px-2 py-1.5 text-sm"
                      title="Branch for new department"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  )}
                  {newDepartmentName.trim() && (
                    <label className="flex items-start gap-2 text-xs text-gray-700 sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={newDepartmentPosAccess}
                        onChange={(e) => setNewDepartmentPosAccess(e.target.checked)}
                        className="mt-0.5 rounded border-gray-300"
                      />
                      <span>
                        Portal logins for this department can use <strong>Sales &amp; POS</strong> plus the employee
                        self-service portal.
                      </span>
                    </label>
                  )}
                  <select value={selectedDesignationId} onChange={(e) => { setSelectedDesignationId(e.target.value); setNewDesignationTitle(''); const des = designationRows.find((d) => String(d.id) === e.target.value); if (des) setFormData((p) => ({ ...p, designation: des.title, ...defaultsFromPayload(des.compensation_defaults) })); }} className="border rounded px-2 py-1.5">
                    <option value="">Designation</option>
                    {designationRows.filter((d) => !selectedDepartmentId || String(d.department) === selectedDepartmentId).map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                  </select>
                  <input placeholder="New position title" value={newDesignationTitle} onChange={(e) => { setNewDesignationTitle(e.target.value); setSelectedDesignationId(''); setFormData((p) => ({ ...p, designation: e.target.value })); }} className="border rounded px-2 py-1.5" />
                </div>
                <select value={selectedEmployeeId} onChange={(e) => setSelectedEmployeeId(e.target.value)} className="w-full border rounded px-2 py-1.5">
                  <option value="">Assign to employee now (optional)</option>
                  {employeeOptions.map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.empCode} — {employee.name}</option>
                  ))}
                </select>
              </div>
            )}
            {assignmentMode === 'employee' && !editingStructure?.isTemplate && (
              <div>
                <label className="block text-sm text-gray-700 mb-2">{assignmentMode === 'employee' ? 'Employee *' : 'Employee (optional)'}</label>
                <select
                  value={selectedEmployeeId}
                  onChange={(e) => {
                    const employeeId = e.target.value;
                    setSelectedEmployeeId(employeeId);
                    const employee = employeeOptions.find((item) => String(item.id) === employeeId);
                    if (employee) {
                      setFormData((prev) => ({
                        ...prev,
                        designation: employee.designation,
                        department: employee.department,
                      }));
                    }
                  }}
                  required={assignmentMode === 'employee' && !editingStructure?.isTemplate}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">{assignmentMode === 'employee' ? 'Select employee' : 'Optional — assign later'}</option>
                  {employeeOptions.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.empCode} - {employee.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {assignmentMode === 'employee' && !editingStructure?.isTemplate && (
                <>
                  <div>
                    <label className="block text-sm text-gray-700 mb-2">Designation</label>
                    <input type="text" name="designation" value={formData.designation} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 mb-2">Department</label>
                    <input type="text" name="department" value={formData.department} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                  </div>
                </>
              )}
              <div>
                <label className="block text-sm text-gray-700 mb-2">Pay grade</label>
                <select
                  name="payGrade"
                  value={formData.payGrade}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select pay grade</option>
                  <option value="Executive">Executive</option>
                  <option value="Senior Management">Senior Management</option>
                  <option value="Senior">Senior</option>
                  <option value="Mid-Level">Mid-Level</option>
                  <option value="Junior">Junior</option>
                  <option value="Entry-Level">Entry-Level</option>
                  {formData.payGrade &&
                    !['Executive', 'Senior Management', 'Senior', 'Mid-Level', 'Junior', 'Entry-Level', ''].includes(
                      formData.payGrade
                    ) && <option value={formData.payGrade}>{formData.payGrade}</option>}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">Base Salary (PKR) *</label>
                <input
                  type="number"
                  name="baseSalary"
                  value={formData.baseSalary}
                  onChange={handleChange}
                  required
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Allowances */}
            <div>
              <h3 className="text-gray-900 mb-3">Allowances</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-2">House Allowance (PKR)</label>
                  <input
                    type="number"
                    name="houseAllowance"
                    value={formData.houseAllowance}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-700 mb-2">Transport Allowance (PKR)</label>
                  <input
                    type="number"
                    name="transportAllowance"
                    value={formData.transportAllowance}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-700 mb-2">Medical Allowance (PKR)</label>
                  <input
                    type="number"
                    name="medicalAllowance"
                    value={formData.medicalAllowance}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Bonus and Benefits */}
            <div>
              <h3 className="text-gray-900 mb-3">Bonus & Benefits</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-2">Bonus Percentage (%)</label>
                  <input
                    type="number"
                    name="bonusPercentage"
                    value={formData.bonusPercentage}
                    onChange={handleChange}
                    min="0"
                    max="100"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-700 mb-2">Leave Entitlement (Days)</label>
                  <input
                    type="number"
                    name="leaveEntitlement"
                    value={formData.leaveEntitlement}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    name="performanceBonusEligible"
                    checked={formData.performanceBonusEligible}
                    onChange={handleChange}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <label className="ml-2 text-sm text-gray-700">Performance Bonus Eligible</label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    name="overtimeEligible"
                    checked={formData.overtimeEligible}
                    onChange={handleChange}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <label className="ml-2 text-sm text-gray-700">Overtime Eligible</label>
                </div>
              </div>

              {formData.overtimeEligible && (
                <div className="mt-4">
                  <label className="block text-sm text-gray-700 mb-2">Overtime Rate Multiplier</label>
                  <input
                    type="number"
                    name="overtimeRate"
                    value={formData.overtimeRate}
                    onChange={handleChange}
                    min="0"
                    step="0.1"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., 1.5 for 1.5x pay"
                  />
                </div>
              )}
            </div>

            {/* Status and Effective Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-700 mb-2">Effective Date *</label>
                <input
                  type="date"
                  name="effectiveDate"
                  value={formData.effectiveDate}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">Status *</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

          </form>
        </Modal>
      )}
    </div>
  );
}
