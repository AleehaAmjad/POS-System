import React, { useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/app/components/ui/dialog';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Plus, Search, Download, Edit, Eye, AlertTriangle, CheckCircle, FileText, TrendingUp } from 'lucide-react';

interface TaxComplianceModuleProps {
  view?: string;
}

export const TaxComplianceModule: React.FC<TaxComplianceModuleProps> = ({ view }) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Render specific views
  const renderView = () => {
    switch (view) {
      case 'tax-configuration':
        return <TaxConfigurationView />;
      case 'product-tax-mapping':
        return <ProductTaxMappingView />;
      case 'payroll-tax':
        return <PayrollTaxView />;
      case 'sales-tax-summary':
        return <SalesTaxSummaryView />;
      case 'monthly-tax-report':
        return <MonthlyTaxReportView />;
      case 'payroll-tax-report':
        return <PayrollTaxReportView />;
      case 'annual-tax-return':
        return <AnnualTaxReturnView />;
      case 'fbr-filing':
        return <FBRFilingView />;
      case 'tax-alerts':
        return <TaxAlertsView />;
      case 'compliance-history':
        return <ComplianceHistoryView />;
      case 'tax-audit-logs':
        return <TaxAuditLogsView />;
      default:
        return <TaxOverviewView />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-slate-900">Tax & Compliance</h2>
        <Button>
          <Download className="w-4 h-4 mr-2" />
          Export Report
        </Button>
      </div>

      {/* Tax Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Tax Collected</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">$48,750</h3>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+8.2%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Tax Payable</p>
              <h3 className="text-3xl font-bold text-red-600 mt-2">$12,450</h3>
              <p className="text-sm text-slate-500 mt-2">Due: Feb 15, 2026</p>
            </div>
            <div className="w-12 h-12 bg-red-50 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Compliance Status</p>
              <h3 className="text-3xl font-bold text-green-600 mt-2">98%</h3>
              <p className="text-sm text-green-600 mt-2">On Track</p>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Pending Filings</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">3</h3>
              <p className="text-sm text-yellow-600 mt-2">Action Required</p>
            </div>
            <div className="w-12 h-12 bg-yellow-50 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* View Content */}
      {renderView()}
    </div>
  );
};

// Tax Configuration View
const TaxConfigurationView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Tax Configuration</h3>
          <p className="text-sm text-slate-600">Configure tax rates and rules</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />Add Tax Rule</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Tax Rule</DialogTitle></DialogHeader>
            <div className="space-y-4 py-4">
              <div><Label>Tax Name</Label><Input placeholder="e.g., Sales Tax" className="mt-1" /></div>
              <div><Label>Tax Rate (%)</Label><Input type="number" placeholder="0.00" className="mt-1" /></div>
              <div><Label>Tax Type</Label>
                <Select><SelectTrigger className="mt-1"><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sales">Sales Tax</SelectItem>
                    <SelectItem value="income">Income Tax</SelectItem>
                    <SelectItem value="withholding">Withholding Tax</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter><Button variant="outline">Cancel</Button><Button>Save Rule</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tax Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Rate (%)</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">Sales Tax</TableCell>
            <TableCell>Sales</TableCell>
            <TableCell>17%</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Active</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Income Tax</TableCell>
            <TableCell>Income</TableCell>
            <TableCell>10%</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Active</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Product Tax Mapping View
const ProductTaxMappingView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Product Tax Mapping</h3>
          <p className="text-sm text-slate-600">Map tax rates to products</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />Map Product</Button>
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
        <Input placeholder="Search products..." className="pl-10" />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Tax Type</TableHead>
            <TableHead>Tax Rate</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">Product A</TableCell>
            <TableCell>Electronics</TableCell>
            <TableCell>Sales Tax</TableCell>
            <TableCell>17%</TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Product B</TableCell>
            <TableCell>Clothing</TableCell>
            <TableCell>Sales Tax</TableCell>
            <TableCell>17%</TableCell>
            <TableCell><Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Payroll Tax View
const PayrollTaxView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Payroll Tax</h3>
        <p className="text-sm text-slate-600">Track payroll tax deductions</p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Gross Salary</TableHead>
            <TableHead>Income Tax</TableHead>
            <TableHead>Social Security</TableHead>
            <TableHead>Total Deductions</TableHead>
            <TableHead>Net Salary</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">John Doe</TableCell>
            <TableCell>$5,000</TableCell>
            <TableCell>$500</TableCell>
            <TableCell>$200</TableCell>
            <TableCell>$700</TableCell>
            <TableCell className="font-semibold">$4,300</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Jane Smith</TableCell>
            <TableCell>$6,000</TableCell>
            <TableCell>$650</TableCell>
            <TableCell>$240</TableCell>
            <TableCell>$890</TableCell>
            <TableCell className="font-semibold">$5,110</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Sales Tax Summary View
const SalesTaxSummaryView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Sales Tax Summary</h3>
          <p className="text-sm text-slate-600">View sales tax collections</p>
        </div>
        <Button variant="outline"><Download className="w-4 h-4 mr-2" />Export</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Period</TableHead>
            <TableHead>Gross Sales</TableHead>
            <TableHead>Taxable Sales</TableHead>
            <TableHead>Tax Collected</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">February 2026</TableCell>
            <TableCell>$125,000</TableCell>
            <TableCell>$115,000</TableCell>
            <TableCell className="font-semibold">$19,550</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Filed</Badge></TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">January 2026</TableCell>
            <TableCell>$98,000</TableCell>
            <TableCell>$92,000</TableCell>
            <TableCell className="font-semibold">$15,640</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Filed</Badge></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Monthly Tax Report View
const MonthlyTaxReportView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Monthly Tax Report</h3>
          <p className="text-sm text-slate-600">Generate monthly tax reports</p>
        </div>
        <div className="flex gap-2">
          <Select defaultValue="feb-2026">
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="feb-2026">February 2026</SelectItem>
              <SelectItem value="jan-2026">January 2026</SelectItem>
            </SelectContent>
          </Select>
          <Button><Download className="w-4 h-4 mr-2" />Generate Report</Button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4 border-slate-200">
          <p className="text-sm text-slate-600">Total Tax Collected</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">$19,550</p>
        </Card>
        <Card className="p-4 border-slate-200">
          <p className="text-sm text-slate-600">Total Tax Paid</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">$18,000</p>
        </Card>
        <Card className="p-4 border-slate-200">
          <p className="text-sm text-slate-600">Balance Payable</p>
          <p className="text-2xl font-bold text-red-600 mt-1">$1,550</p>
        </Card>
      </div>
    </div>
  </Card>
);

// Payroll Tax Report View
const PayrollTaxReportView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Payroll Tax Report</h3>
          <p className="text-sm text-slate-600">View payroll tax summaries</p>
        </div>
        <Button><Download className="w-4 h-4 mr-2" />Export Report</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Month</TableHead>
            <TableHead>Total Gross Pay</TableHead>
            <TableHead>Income Tax</TableHead>
            <TableHead>Social Security</TableHead>
            <TableHead>Total Tax</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">February 2026</TableCell>
            <TableCell>$125,000</TableCell>
            <TableCell>$12,500</TableCell>
            <TableCell>$5,000</TableCell>
            <TableCell className="font-semibold">$17,500</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">January 2026</TableCell>
            <TableCell>$120,000</TableCell>
            <TableCell>$12,000</TableCell>
            <TableCell>$4,800</TableCell>
            <TableCell className="font-semibold">$16,800</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Annual Tax Return View
const AnnualTaxReturnView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Annual Tax Return</h3>
          <p className="text-sm text-slate-600">Manage annual tax returns</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />Prepare Return</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tax Year</TableHead>
            <TableHead>Filing Date</TableHead>
            <TableHead>Total Tax</TableHead>
            <TableHead>Amount Paid</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">2025</TableCell>
            <TableCell>2026-03-15</TableCell>
            <TableCell>$145,000</TableCell>
            <TableCell>$145,000</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Filed</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button></TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">2024</TableCell>
            <TableCell>2025-03-15</TableCell>
            <TableCell>$132,000</TableCell>
            <TableCell>$132,000</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Filed</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// FBR Filing View
const FBRFilingView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">FBR Filing</h3>
          <p className="text-sm text-slate-600">Manage FBR tax filings</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />New Filing</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Filing Type</TableHead>
            <TableHead>Period</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">Sales Tax Return</TableCell>
            <TableCell>Feb 2026</TableCell>
            <TableCell>2026-03-15</TableCell>
            <TableCell>$19,550</TableCell>
            <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm">File Now</Button></TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Income Tax Return</TableCell>
            <TableCell>Jan 2026</TableCell>
            <TableCell>2026-02-15</TableCell>
            <TableCell>$15,640</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Filed</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Tax Alerts View
const TaxAlertsView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Tax Alerts</h3>
        <p className="text-sm text-slate-600">View tax-related alerts and notifications</p>
      </div>
      <div className="space-y-3">
        <Card className="p-4 border-l-4 border-l-red-500 bg-red-50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Sales Tax Filing Due Soon</p>
              <p className="text-sm text-slate-600 mt-1">February sales tax return is due on March 15, 2026</p>
              <p className="text-xs text-slate-500 mt-2">Due in 3 days</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-l-4 border-l-yellow-500 bg-yellow-50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Payroll Tax Verification Required</p>
              <p className="text-sm text-slate-600 mt-1">Please verify payroll tax calculations for Q1 2026</p>
              <p className="text-xs text-slate-500 mt-2">Action required</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-l-4 border-l-green-500 bg-green-50">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">January Tax Filing Completed</p>
              <p className="text-sm text-slate-600 mt-1">Your January tax return has been successfully filed</p>
              <p className="text-xs text-slate-500 mt-2">Completed 5 days ago</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  </Card>
);

// Compliance History View
const ComplianceHistoryView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Compliance History</h3>
        <p className="text-sm text-slate-600">View compliance records</p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Compliance Type</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>2026-01-15</TableCell>
            <TableCell className="font-medium">Sales Tax Filing</TableCell>
            <TableCell>January 2026 sales tax return filed</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Compliant</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button></TableCell>
          </TableRow>
          <TableRow>
            <TableCell>2025-12-20</TableCell>
            <TableCell className="font-medium">Payroll Tax</TableCell>
            <TableCell>Q4 2025 payroll tax submitted</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Compliant</Badge></TableCell>
            <TableCell><Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Tax Audit Logs View
const TaxAuditLogsView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Tax Audit Logs</h3>
        <p className="text-sm text-slate-600">View tax-related audit trail</p>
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
            <TableCell>Tax Configuration Updated</TableCell>
            <TableCell>Sales tax rate changed from 16% to 17%</TableCell>
            <TableCell>192.168.1.100</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>2026-02-10 03:15 PM</TableCell>
            <TableCell className="font-medium">Jane Manager</TableCell>
            <TableCell>Tax Return Filed</TableCell>
            <TableCell>January 2026 sales tax return submitted</TableCell>
            <TableCell>192.168.1.101</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
);

// Tax Overview View
const TaxOverviewView: React.FC = () => (
  <Card className="p-6 border-slate-200">
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-slate-900">Tax & Compliance Overview</h3>
      <div className="grid grid-cols-2 gap-4">
        <Card className="p-4 border-slate-200 cursor-pointer hover:shadow-md transition-shadow">
          <h4 className="font-semibold text-slate-900 mb-2">Upcoming Filings</h4>
          <p className="text-sm text-slate-600">3 filings due this month</p>
          <Button variant="link" className="p-0 h-auto mt-2">View All →</Button>
        </Card>
        <Card className="p-4 border-slate-200 cursor-pointer hover:shadow-md transition-shadow">
          <h4 className="font-semibold text-slate-900 mb-2">Recent Activity</h4>
          <p className="text-sm text-slate-600">12 tax transactions processed</p>
          <Button variant="link" className="p-0 h-auto mt-2">View All →</Button>
        </Card>
      </div>
    </div>
  </Card>
);
