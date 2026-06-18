import { Layout } from '@/components/layout/Layout';
import { KPICard } from '@/components/common/KPICard';
import { Calendar, FileText, DollarSign, Clock } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { attendanceAPI, payrollAPI, unwrapResults } from '@/services/api';

type AttendanceRow = {
  id: number;
  date: string;
  check_in?: string | null;
  check_out?: string | null;
  is_present: boolean;
  is_late: boolean;
  overtime_hours?: string | number;
};

type LeaveTypeRow = {
  id: number;
  name: string;
  max_days_yearly: number;
  is_paid: boolean;
  carry_forward: boolean;
};

type LeaveRow = {
  id: number;
  leave_type: number;
  leave_type_name?: string;
  from_date: string;
  to_date: string;
  days: number;
  reason: string;
  status: string;
};

type PayslipRow = {
  id: number;
  employee_name?: string;
  emp_code?: string;
  month: number;
  year: number;
  gross_salary: string | number;
  total_deductions: string | number;
  net_salary: string | number;
  generated_at: string;
};

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const formatTime = (time?: string | null) => (time ? time.slice(0, 5) : '--:--');

const money = (value: string | number | undefined) => Number(value ?? 0).toLocaleString();

export default function EmployeeSelfService() {
  const [activeTab, setActiveTab] = useState('attendance');
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [showApplyLeaveModal, setShowApplyLeaveModal] = useState(false);
  const [showPayslipModal, setShowPayslipModal] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<PayslipRow | null>(null);
  const [attendanceRows, setAttendanceRows] = useState<AttendanceRow[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeRow[]>([]);
  const [myLeaves, setMyLeaves] = useState<LeaveRow[]>([]);
  const [payslips, setPayslips] = useState<PayslipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [correctionRequest, setCorrectionRequest] = useState({
    date: '',
    clockIn: '',
    clockOut: '',
    reason: ''
  });
  const [leaveRequest, setLeaveRequest] = useState({
    startDate: '',
    endDate: '',
    leaveType: '',
    reason: ''
  });

  const tabs = ['attendance', 'payslips', 'leaves', 'tax-deductions'];

  const loadEmployeeData = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const [attendanceRes, typesRes, leavesRes, payslipRes] = await Promise.allSettled([
        attendanceAPI.myAttendance({ page_size: 30 }),
        attendanceAPI.leaveTypes(),
        attendanceAPI.myLeaves(),
        attendanceAPI.myPayslips(),
      ]);

      if (attendanceRes.status === 'fulfilled') {
        setAttendanceRows((unwrapResults(attendanceRes.value.data) as AttendanceRow[]).slice(0, 10));
      } else {
        setAttendanceRows([]);
      }

      if (typesRes.status === 'fulfilled') {
        const types = unwrapResults(typesRes.value.data) as LeaveTypeRow[];
        setLeaveTypes(types);
        setLeaveRequest((prev) => ({ ...prev, leaveType: prev.leaveType || String(types[0]?.id ?? '') }));
      } else {
        setLeaveTypes([]);
      }

      if (leavesRes.status === 'fulfilled') {
        setMyLeaves(unwrapResults(leavesRes.value.data) as LeaveRow[]);
      } else {
        setMyLeaves([]);
      }

      if (payslipRes.status === 'fulfilled') {
        setPayslips(unwrapResults(payslipRes.value.data) as PayslipRow[]);
      } else {
        setPayslips([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployeeData();
  }, []);

  const leaveSummary = useMemo(() => {
    const approved = myLeaves.filter((leave) => leave.status === 'approved');
    const used = approved.reduce((sum, leave) => sum + Number(leave.days || 0), 0);
    const allocated = leaveTypes.reduce((sum, type) => sum + Number(type.max_days_yearly || 0), 0);
    return {
      allocated,
      used,
      remaining: Math.max(allocated - used, 0),
      pending: myLeaves.filter((leave) => leave.status === 'pending').length,
    };
  }, [leaveTypes, myLeaves]);

  const attendancePercent = useMemo(() => {
    if (!attendanceRows.length) return 0;
    const present = attendanceRows.filter((row) => row.is_present).length;
    return Math.round((present / attendanceRows.length) * 100);
  }, [attendanceRows]);

  const latestPayslip = payslips[0];
  const selectedPayslipLabel = selectedPayslip
    ? `${MONTHS[selectedPayslip.month - 1] || selectedPayslip.month} ${selectedPayslip.year}`
    : '';

  const handleViewPayslip = (payslip: PayslipRow) => {
    setSelectedPayslip(payslip);
    setShowPayslipModal(true);
  };

  const handleRequestCorrection = () => {
    setShowCorrectionModal(true);
  };

  const handleSubmitCorrection = async () => {
    if (!correctionRequest.date || !correctionRequest.reason) {
      alert('Please fill in all required fields');
      return;
    }
    try {
      await attendanceAPI.createMyCorrection({
        date: correctionRequest.date,
        requested_check_in: correctionRequest.clockIn || null,
        requested_check_out: correctionRequest.clockOut || null,
        reason: correctionRequest.reason,
      });
      setShowCorrectionModal(false);
      setCorrectionRequest({ date: '', clockIn: '', clockOut: '', reason: '' });
      setMessage('Attendance correction request submitted and sent to HR for review.');
    } catch (err: unknown) {
      const detail =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : null;
      alert(detail || 'Could not submit correction request. Ensure your login is linked to an employee profile.');
    }
  };

  const handleApplyLeave = () => {
    setShowApplyLeaveModal(true);
  };

  const handleSubmitLeave = async () => {
    if (!leaveRequest.startDate || !leaveRequest.endDate || !leaveRequest.reason) {
      alert('Please fill in all required fields');
      return;
    }
    if (!leaveTypes.length) {
      alert('Could not load leave types. Check your connection or ask HR to configure leave types.');
      return;
    }
    if (!leaveRequest.leaveType) {
      alert('Please select a leave type.');
      return;
    }
    
    const startDate = new Date(leaveRequest.startDate);
    const endDate = new Date(leaveRequest.endDate);
    if (endDate < startDate) {
      alert('End date cannot be before start date.');
      return;
    }
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    try {
      await attendanceAPI.createMyLeave({
        leave_type: Number(leaveRequest.leaveType),
        from_date: leaveRequest.startDate,
        to_date: leaveRequest.endDate,
        days,
        reason: leaveRequest.reason,
      });
      setShowApplyLeaveModal(false);
      setLeaveRequest({ startDate: '', endDate: '', leaveType: String(leaveTypes[0]?.id ?? ''), reason: '' });
      setMessage('Leave request submitted and sent to HR for approval.');
      await loadEmployeeData();
    } catch (err: unknown) {
      const detail =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : null;
      alert(detail || 'Could not submit leave request. Ensure your login is linked to an employee profile.');
    }
  };

  const handleDownloadTaxCertificate = () => {
    const csvContent = [
      ['HRMS Pro - Tax Certificate'],
      ['Employee Tax Deduction Certificate - 2025'],
      [''],
      ['Employee Details'],
      ['Employee Name', latestPayslip?.employee_name || 'Employee'],
      ['Employee ID', latestPayslip?.emp_code || ''],
      ['Department', ''],
      ['Designation', ''],
      ['Tax Year', '2025'],
      [''],
      ['Tax Summary'],
      ['Gross Annual Salary', 'PKR 1,020,000'],
      ['Total Tax Deducted', 'PKR 153,000'],
      ['Monthly Tax Deduction', 'PKR 12,750'],
      ['EOBI Contribution', 'PKR 18,000'],
      ['Provident Fund', 'PKR 84,000'],
      [''],
      ['Monthly Breakdown'],
      ['Month', 'Gross Salary', 'Tax Deducted', 'Net Salary'],
      ['January', '85,000', '12,750', '63,750'],
      ['February', '85,000', '12,750', '63,750'],
      ['March', '85,000', '12,750', '63,750'],
      ['April', '85,000', '12,750', '63,750'],
      ['May', '85,000', '12,750', '63,750'],
      ['June', '85,000', '12,750', '63,750'],
      ['July', '85,000', '12,750', '63,750'],
      ['August', '85,000', '12,750', '63,750'],
      ['September', '85,000', '12,750', '63,750'],
      ['October', '85,000', '12,750', '63,750'],
      ['November', '85,000', '12,750', '63,750'],
      ['December', '85,000', '12,750', '63,750'],
      [''],
      ['This is a system-generated certificate for tax filing purposes.']
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tax-certificate-2025.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadPayslip = async (payslip: PayslipRow) => {
    const month = `${MONTHS[payslip.month - 1] || payslip.month} ${payslip.year}`;
    try {
      const { data } = await payrollAPI.downloadPayslip(payslip.id);
      const url = window.URL.createObjectURL(data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payslip-${month.toLowerCase().replace(/\s+/g, '-')}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Could not download payslip from payroll records.');
    }
  };

  return (
    <Layout userRole="employee">
      <div className="space-y-6">
        <div>
          <h1 className="text-gray-900 mb-1">Employee Self-Service Portal</h1>
          <p className="text-gray-600">Access your personal HR information</p>
        </div>
        {message && <p className="text-sm text-green-700">{message}</p>}
        {loading && <p className="text-sm text-gray-500">Loading your HR data...</p>}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <KPICard
            title="Leave Balance"
            value={`${leaveSummary.remaining} days`}
            icon={Calendar}
            color="blue"
          />
          <KPICard
            title="This Month Salary"
            value={latestPayslip ? `PKR ${money(latestPayslip.net_salary)}` : 'No payslip'}
            icon={DollarSign}
            color="green"
          />
          <KPICard
            title="Attendance %"
            value={attendanceRows.length ? `${attendancePercent}%` : 'No logs'}
            icon={Clock}
            color="purple"
          />
          <KPICard
            title="Pending Requests"
            value={String(leaveSummary.pending)}
            icon={FileText}
            color="orange"
          />
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="border-b border-gray-200 px-6">
            <div className="flex gap-6">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 capitalize ${
                    activeTab === tab
                      ? 'border-b-2 border-blue-600 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'attendance' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-gray-900">My Attendance</h3>
                  <Button variant="primary" size="sm" onClick={handleRequestCorrection}>Request Correction</Button>
                </div>
                <div className="space-y-2">
                  {attendanceRows.map((record) => (
                    <div key={record.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">{formatDate(record.date)}</p>
                        <p className="text-xs text-gray-500">{formatTime(record.check_in)} - {formatTime(record.check_out)}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-600">{Number(record.overtime_hours ?? 0)} OT</span>
                        <Badge variant={record.is_present ? (record.is_late ? 'warning' : 'success') : 'danger'}>
                          {record.is_present ? (record.is_late ? 'late' : 'present') : 'absent'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {attendanceRows.length === 0 && !loading && (
                    <p className="text-sm text-gray-500">No attendance records found.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'payslips' && (
              <div className="space-y-4">
                <h3 className="text-gray-900">My Payslips</h3>
                <div className="space-y-2">
                  {payslips.map((payslip) => (
                    <div key={payslip.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <span className="text-gray-900">
                        {MONTHS[payslip.month - 1] || payslip.month} {payslip.year}
                      </span>
                      <Button variant="secondary" size="sm" onClick={() => handleViewPayslip(payslip)}>View Payslip</Button>
                    </div>
                  ))}
                  {payslips.length === 0 && !loading && (
                    <p className="text-sm text-gray-500">No payslips have been generated yet.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'leaves' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-gray-900">My Leaves</h3>
                  <Button variant="primary" size="sm" onClick={handleApplyLeave}>Apply Leave</Button>
                </div>
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-2xl text-blue-600 mb-1">{leaveSummary.allocated}</p>
                    <p className="text-sm text-gray-600">Total Annual Leaves</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl text-green-600 mb-1">{leaveSummary.remaining}</p>
                    <p className="text-sm text-gray-600">Remaining</p>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <p className="text-2xl text-orange-600 mb-1">{leaveSummary.used}</p>
                    <p className="text-sm text-gray-600">Used</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="text-gray-700">Recent Requests</h4>
                  {myLeaves.map((leave) => (
                    <div key={leave.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div>
                        <p className="text-sm text-gray-900">
                          {formatDate(leave.from_date)} - {formatDate(leave.to_date)}
                        </p>
                        <p className="text-xs text-gray-500">{leave.days} day(s)</p>
                      </div>
                      <Badge variant={leave.status === 'approved' ? 'success' : leave.status === 'rejected' ? 'danger' : 'warning'}>
                        {leave.status}
                      </Badge>
                    </div>
                  ))}
                  {myLeaves.length === 0 && !loading && (
                    <p className="text-sm text-gray-500">No leave requests found.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'tax-deductions' && (
              <div className="space-y-4">
                <h3 className="text-gray-900">My Tax Deductions</h3>
                <div className="space-y-4">
                  <div className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">Monthly Tax Deduction</span>
                      <span className="text-gray-900">Shown on payroll tax reports</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">YTD Tax Paid</span>
                      <span className="text-gray-900">Based on paid payroll runs</span>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" onClick={handleDownloadTaxCertificate}>Download Tax Certificate</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Correction Modal */}
      <Modal
        isOpen={showCorrectionModal}
        onClose={() => setShowCorrectionModal(false)}
        title="Request Attendance Correction"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="text-gray-600">Date</label>
            <input
              type="date"
              value={correctionRequest.date}
              onChange={(e) => setCorrectionRequest({ ...correctionRequest, date: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="text-gray-600">Clock In</label>
            <input
              type="time"
              value={correctionRequest.clockIn}
              onChange={(e) => setCorrectionRequest({ ...correctionRequest, clockIn: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="text-gray-600">Clock Out</label>
            <input
              type="time"
              value={correctionRequest.clockOut}
              onChange={(e) => setCorrectionRequest({ ...correctionRequest, clockOut: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="text-gray-600">Reason</label>
            <input
              type="text"
              value={correctionRequest.reason}
              onChange={(e) => setCorrectionRequest({ ...correctionRequest, reason: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="primary" size="sm" onClick={handleSubmitCorrection}>Submit</Button>
        </div>
      </Modal>

      {/* Apply Leave Modal */}
      <Modal
        isOpen={showApplyLeaveModal}
        onClose={() => setShowApplyLeaveModal(false)}
        title="Apply for Leave"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="text-gray-600">Start Date</label>
            <input
              type="date"
              value={leaveRequest.startDate}
              onChange={(e) => setLeaveRequest({ ...leaveRequest, startDate: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="text-gray-600">End Date</label>
            <input
              type="date"
              value={leaveRequest.endDate}
              onChange={(e) => setLeaveRequest({ ...leaveRequest, endDate: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="text-gray-600">Leave Type</label>
            <select
              value={leaveRequest.leaveType}
              onChange={(e) => setLeaveRequest({ ...leaveRequest, leaveType: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              {leaveTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-4">
            <label className="text-gray-600">Reason</label>
            <input
              type="text"
              value={leaveRequest.reason}
              onChange={(e) => setLeaveRequest({ ...leaveRequest, reason: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="primary" size="sm" onClick={handleSubmitLeave}>Submit</Button>
        </div>
      </Modal>

      {/* Payslip Modal */}
      <Modal
        isOpen={showPayslipModal}
        onClose={() => setShowPayslipModal(false)}
        title={`Payslip for ${selectedPayslipLabel}`}
      >
        {selectedPayslip && <div className="space-y-6">
          {/* Company Header */}
          <div className="text-center border-b border-gray-200 pb-4">
            <h2 className="text-xl text-gray-900">HRMS Pro</h2>
            <p className="text-sm text-gray-600">Salary Slip for {selectedPayslipLabel}</p>
          </div>

          {/* Employee Details */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-gray-900 mb-3">Employee Details</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-600">Employee Name</p>
                <p className="text-gray-900">{selectedPayslip.employee_name || 'Employee'}</p>
              </div>
              <div>
                <p className="text-gray-600">Employee ID</p>
                <p className="text-gray-900">{selectedPayslip.emp_code || ''}</p>
              </div>
              <div>
                <p className="text-gray-600">Payment Date</p>
                <p className="text-gray-900">{new Date(selectedPayslip.generated_at).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          {/* Earnings */}
          <div>
            <h3 className="text-gray-900 mb-3">Earnings</h3>
            <div className="space-y-2">
              <div className="flex justify-between py-2 bg-blue-50 px-3 rounded">
                <span className="text-gray-900">Gross Salary</span>
                <span className="text-gray-900">PKR {money(selectedPayslip.gross_salary)}</span>
              </div>
            </div>
          </div>

          {/* Deductions */}
          <div>
            <h3 className="text-gray-900 mb-3">Deductions</h3>
            <div className="space-y-2">
              <div className="flex justify-between py-2 bg-red-50 px-3 rounded">
                <span className="text-gray-900">Total Deductions</span>
                <span className="text-gray-900">PKR {money(selectedPayslip.total_deductions)}</span>
              </div>
            </div>
          </div>

          {/* Net Salary */}
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg p-4">
            <div className="flex justify-between items-center">
              <span className="text-lg">Net Salary</span>
              <span className="text-2xl">PKR {money(selectedPayslip.net_salary)}</span>
            </div>
          </div>

          {/* Note */}
          <div className="text-center text-sm text-gray-600 pt-4 border-t border-gray-200">
            <p>This is a system-generated payslip and does not require a signature.</p>
          </div>

          {/* Download Button */}
          <div className="flex gap-3">
            <Button 
              variant="primary" 
              fullWidth
              onClick={() => {
                handleDownloadPayslip(selectedPayslip);
                setShowPayslipModal(false);
              }}
            >
              Download PDF
            </Button>
            <Button 
              variant="secondary" 
              fullWidth
              onClick={() => setShowPayslipModal(false)}
            >
              Close
            </Button>
          </div>
        </div>}
      </Modal>
    </Layout>
  );
}
