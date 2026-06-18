import React from 'react';
import { Plus, Search, Download, Edit, Eye, Users, Clock, Calendar, CheckCircle, TrendingUp, Loader2 } from 'lucide-react';
import { getEmployees, getAttendanceRecords, saveEmployee } from '@/services/hrService';
import { toast } from 'sonner';

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  status: string;
  email: string;
  phone?: string;
  joining_date?: string;
}

export interface Attendance {
  id: string;
  employee_name: string;
  date: string;
  check_in: string;
  check_out: string;
  hours: number;
  status: string;
}

interface HRModuleProps {
  view?: string;
}

export const HRModule: React.FC<HRModuleProps> = ({ view }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [empData, attData] = await Promise.all([getEmployees(), getAttendanceRecords()]);
      setEmployees(empData as any);
      setAttendance(attData as any);
    } catch (error) {
      toast.error('Failed to fetch HR data');
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, []);

  // Render specific views
  const renderView = () => {
    switch (view) {
      case 'employees':
        return <EmployeesView employees={employees} isLoading={isLoading} onRefresh={fetchData} />;
      case 'attendance':
        return <AttendanceView attendance={attendance} isLoading={isLoading} onRefresh={fetchData} />;
      case 'leave-management':
        return <LeaveManagementView />;
      case 'compensation-structure':
        return <CompensationStructureView />;
      case 'shifts-overtime':
        return <ShiftsOvertimeView />;
      case 'payroll-draft':
        return <PayrollDraftView />;
      case 'payroll-approval':
        return <PayrollApprovalView />;
      case 'payslips':
        return <PayslipsView />;
      case 'hr-reports':
        return <HRReportsView />;
      case 'audit-logs':
        return <AuditLogsView />;
      case 'payroll':
        return <PayrollView />;
      default:
        return <EmployeesView />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-slate-900">HR & Payroll Management</h2>
        <Button>
          <Download className="w-4 h-4 mr-2" />
          Export Report
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Employees</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">45</h3>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+2 this month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Present Today</p>
              <h3 className="text-3xl font-bold text-green-600 mt-2">42</h3>
              <p className="text-sm text-slate-500 mt-2">93% Attendance</p>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">On Leave</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">3</h3>
              <p className="text-sm text-slate-500 mt-2">2 pending requests</p>
            </div>
            <div className="w-12 h-12 bg-yellow-50 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Monthly Payroll</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">$125K</h3>
              <p className="text-sm text-slate-500 mt-2">Next: Feb 28</p>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* View Content */}
      {renderView()}
    </div>
  );
};

// Employees View
const EmployeesView: React.FC<{ employees: Employee[], isLoading: boolean, onRefresh: () => void }> = ({ employees, isLoading, onRefresh }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    department: '',
    position: '',
  });

  const handleAdd = async () => {
    try {
      await saveEmployee({
        name: `${form.first_name} ${form.last_name}`,
        email: form.email,
        department: form.department,
        role: form.position,
        status: 'Active'
      } as any);
      toast.success('Employee added successfully');
      setShowAdd(false);
      setForm({ first_name: '', last_name: '', email: '', department: '', position: '' });
      onRefresh();
    } catch (error) {
      toast.error('Failed to add employee');
    }
  };

  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Employees</h3>
            <p className="text-sm text-slate-600">Manage employee records</p>
          </div>
          <Dialog open={showAdd} onOpenChange={setShowAdd}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Add Employee</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader><DialogTitle>Add New Employee</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>First Name</Label>
                    <Input 
                      placeholder="John" 
                      className="mt-1" 
                      value={form.first_name}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Last Name</Label>
                    <Input 
                      placeholder="Doe" 
                      className="mt-1" 
                      value={form.last_name}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label>Email</Label>
                  <Input 
                    type="email" 
                    placeholder="john@example.com" 
                    className="mt-1" 
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Department</Label>
                    <Select onValueChange={(v) => setForm({ ...form, department: v })} value={form.department}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Sales">Sales</SelectItem>
                        <SelectItem value="IT">IT</SelectItem>
                        <SelectItem value="HR">HR</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Position</Label>
                    <Input 
                      placeholder="Position" 
                      className="mt-1" 
                      value={form.position}
                      onChange={(e) => setForm({ ...form, position: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
                <Button onClick={handleAdd}>Add Employee</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search employees..." className="pl-10" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Position</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-slate-400" />
                </TableCell>
              </TableRow>
            ) : employees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                  No employees found
                </TableCell>
              </TableRow>
            ) : (
              employees.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell className="font-medium">EMP-{employee.id}</TableCell>
                  <TableCell>{employee.name}</TableCell>
                  <TableCell>{employee.department}</TableCell>
                  <TableCell>{employee.role}</TableCell>
                  <TableCell><Badge className="bg-green-100 text-green-700">{employee.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};

// Attendance View
const AttendanceView: React.FC<{ attendance: Attendance[], isLoading: boolean, onRefresh: () => void }> = ({ attendance, isLoading, onRefresh }) => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Attendance</h3>
          <p className="text-sm text-slate-600">Track employee attendance</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />Mark Attendance</Button>
      </div>
      <div className="flex gap-4">
        <Input type="date" className="w-48" />
        <Select defaultValue="all">
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            <SelectItem value="Sales">Sales</SelectItem>
            <SelectItem value="IT">IT</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Check In</TableHead>
            <TableHead>Check Out</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={5} className="h-32 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-slate-400" />
              </TableCell>
            </TableRow>
          ) : attendance.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="h-32 text-center text-slate-500">
                No attendance records found
              </TableCell>
            </TableRow>
          ) : (
            attendance.map((record, idx) => (
              <TableRow key={idx}>
                <TableCell className="font-medium">{record.employee_name}</TableCell>
                <TableCell>{record.date}</TableCell>
                <TableCell>{record.check_in}</TableCell>
                <TableCell>{record.check_out}</TableCell>
                <TableCell>
                  <Badge className={record.status === 'Present' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                    {record.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Leave Management View
const LeaveManagementView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Leave Management</h3>
          <p className="text-sm text-slate-600">Manage leave requests</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />New Leave Request</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Leave Type</TableHead>
            <TableHead>From Date</TableHead>
            <TableHead>To Date</TableHead>
            <TableHead>Days</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">John Doe</TableCell>
            <TableCell>Annual Leave</TableCell>
            <TableCell>2026-02-20</TableCell>
            <TableCell>2026-02-25</TableCell>
            <TableCell>5</TableCell>
            <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
            <TableCell>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm">Approve</Button>
                <Button variant="ghost" size="sm">Reject</Button>
              </div>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Jane Smith</TableCell>
            <TableCell>Sick Leave</TableCell>
            <TableCell>2026-02-15</TableCell>
            <TableCell>2026-02-17</TableCell>
            <TableCell>2</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Approved</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Compensation Structure View
const CompensationStructureView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Compensation Structure</h3>
          <p className="text-sm text-slate-600">Define salary structures and allowances</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />Add Structure</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Position</TableHead>
            <TableHead>Base Salary</TableHead>
            <TableHead>Allowances</TableHead>
            <TableHead>Total Package</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">Senior Developer</TableCell>
            <TableCell>$5,000</TableCell>
            <TableCell>$1,500</TableCell>
            <TableCell className="font-semibold">$6,500</TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Sales Manager</TableCell>
            <TableCell>$4,500</TableCell>
            <TableCell>$1,200</TableCell>
            <TableCell className="font-semibold">$5,700</TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Shifts & Overtime View
const ShiftsOvertimeView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Shifts & Overtime</h3>
          <p className="text-sm text-slate-600">Manage shifts and overtime hours</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />Add Shift</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Shift</TableHead>
            <TableHead>Regular Hours</TableHead>
            <TableHead>Overtime Hours</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">John Doe</TableCell>
            <TableCell>Morning (9 AM - 5 PM)</TableCell>
            <TableCell>8</TableCell>
            <TableCell className="text-orange-600 font-semibold">2</TableCell>
            <TableCell>2026-02-11</TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Jane Smith</TableCell>
            <TableCell>Evening (2 PM - 10 PM)</TableCell>
            <TableCell>8</TableCell>
            <TableCell className="text-orange-600 font-semibold">1</TableCell>
            <TableCell>2026-02-11</TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Payroll Draft View
const PayrollDraftView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Payroll Draft</h3>
          <p className="text-sm text-slate-600">Review and edit draft payroll</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">Calculate Payroll</Button>
          <Button>Submit for Approval</Button>
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Base Salary</TableHead>
            <TableHead>Allowances</TableHead>
            <TableHead>Overtime</TableHead>
            <TableHead>Deductions</TableHead>
            <TableHead>Net Salary</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">John Doe</TableCell>
            <TableCell>$5,000</TableCell>
            <TableCell>$1,500</TableCell>
            <TableCell>$300</TableCell>
            <TableCell>$800</TableCell>
            <TableCell className="font-semibold text-green-600">$6,000</TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Jane Smith</TableCell>
            <TableCell>$4,500</TableCell>
            <TableCell>$1,200</TableCell>
            <TableCell>$150</TableCell>
            <TableCell>$700</TableCell>
            <TableCell className="font-semibold text-green-600">$5,150</TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Payroll Approval View
const PayrollApprovalView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Payroll Approval</h3>
          <p className="text-sm text-slate-600">Approve payroll for processing</p>
        </div>
        <Button>Approve All</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Period</TableHead>
            <TableHead>Total Employees</TableHead>
            <TableHead>Gross Amount</TableHead>
            <TableHead>Total Deductions</TableHead>
            <TableHead>Net Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">February 2026</TableCell>
            <TableCell>45</TableCell>
            <TableCell>$150,000</TableCell>
            <TableCell>$25,000</TableCell>
            <TableCell className="font-semibold">$125,000</TableCell>
            <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
            <TableCell>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm">Approve</Button>
                <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
              </div>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">January 2026</TableCell>
            <TableCell>45</TableCell>
            <TableCell>$148,000</TableCell>
            <TableCell>$24,000</TableCell>
            <TableCell className="font-semibold">$124,000</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Approved</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Payslips View
const PayslipsView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Payslips</h3>
          <p className="text-sm text-slate-600">View and download payslips</p>
        </div>
        <Button><Download className="w-4 h-4 mr-2" />Download All</Button>
      </div>
      <div className="flex gap-4">
        <Select defaultValue="feb-2026">
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="feb-2026">February 2026</SelectItem>
            <SelectItem value="jan-2026">January 2026</SelectItem>
          </SelectContent>
        </Select>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search employee..." className="pl-10" />
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Period</TableHead>
            <TableHead>Gross Salary</TableHead>
            <TableHead>Deductions</TableHead>
            <TableHead>Net Salary</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">John Doe</TableCell>
            <TableCell>Feb 2026</TableCell>
            <TableCell>$6,800</TableCell>
            <TableCell>$800</TableCell>
            <TableCell className="font-semibold">$6,000</TableCell>
            <TableCell>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                <Button variant="ghost" size="sm"><Download className="w-4 h-4" /></Button>
              </div>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Jane Smith</TableCell>
            <TableCell>Feb 2026</TableCell>
            <TableCell>$5,850</TableCell>
            <TableCell>$700</TableCell>
            <TableCell className="font-semibold">$5,150</TableCell>
            <TableCell>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                <Button variant="ghost" size="sm"><Download className="w-4 h-4" /></Button>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// HR Reports View
const HRReportsView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">HR Reports</h3>
        <p className="text-sm text-slate-600">Generate HR analytics and reports</p>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4 border-slate-200 cursor-pointer hover:shadow-md transition-shadow">
          <h4 className="font-semibold text-slate-900 mb-2">Attendance Report</h4>
          <p className="text-sm text-slate-600 mb-3">Monthly attendance summary</p>
          <Button variant="outline" className="w-full"><Download className="w-4 h-4 mr-2" />Generate</Button>
        </Card>
        <Card className="p-4 border-slate-200 cursor-pointer hover:shadow-md transition-shadow">
          <h4 className="font-semibold text-slate-900 mb-2">Payroll Summary</h4>
          <p className="text-sm text-slate-600 mb-3">Payroll breakdown by department</p>
          <Button variant="outline" className="w-full"><Download className="w-4 h-4 mr-2" />Generate</Button>
        </Card>
        <Card className="p-4 border-slate-200 cursor-pointer hover:shadow-md transition-shadow">
          <h4 className="font-semibold text-slate-900 mb-2">Leave Report</h4>
          <p className="text-sm text-slate-600 mb-3">Leave utilization analysis</p>
          <Button variant="outline" className="w-full"><Download className="w-4 h-4 mr-2" />Generate</Button>
        </Card>
      </div>
    </div>
  </Card>
);

// Audit Logs View
const AuditLogsView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Audit Logs</h3>
        <p className="text-sm text-slate-600">View HR activity audit trail</p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Details</TableHead>
            <TableHead>IP Address</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>2026-02-11 10:30 AM</TableCell>
            <TableCell className="font-medium">John Admin</TableCell>
            <TableCell>Employee Added</TableCell>
            <TableCell>Added new employee: Sarah Wilson</TableCell>
            <TableCell>192.168.1.100</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>2026-02-11 09:15 AM</TableCell>
            <TableCell className="font-medium">Jane Manager</TableCell>
            <TableCell>Leave Approved</TableCell>
            <TableCell>Approved leave for John Doe (5 days)</TableCell>
            <TableCell>192.168.1.101</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>2026-02-10 04:45 PM</TableCell>
            <TableCell className="font-medium">John Admin</TableCell>
            <TableCell>Payroll Processed</TableCell>
            <TableCell>Processed payroll for January 2026</TableCell>
            <TableCell>192.168.1.100</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Payroll View (backward compatibility)
const PayrollView: React.FC = () => (
  <PayrollDraftView />
);
