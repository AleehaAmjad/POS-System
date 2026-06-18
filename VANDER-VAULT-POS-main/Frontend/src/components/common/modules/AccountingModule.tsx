import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Calculator,
  Plus,
  Search,
  FileText,
  BarChart3,
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign
} from 'lucide-react';
import { ExpenseView } from './accounting/ExpenseView';
import { JournalEntryView } from './accounting/JournalEntryView';
import { BankAccountView } from './accounting/BankAccountView';
import { BankDepositView } from './accounting/BankDepositView';
import { CreditNoteView } from './accounting/CreditNoteView';
import { DebitNoteView } from './accounting/DebitNoteView';
import { FundsTransferView } from './accounting/FundsTransferView';
import { OtherCollectionsView } from './accounting/OtherCollectionsView';
import { OtherPaymentsView } from './accounting/OtherPaymentsView';
import { InstrumentsView } from './accounting/InstrumentsView';
import { OtherContactSettlementView } from './accounting/OtherContactSettlementView';

interface AccountingModuleProps {
  view?: string;
}

export const AccountingModule: React.FC<AccountingModuleProps> = ({ view }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');

  // Render specific view based on navigation
  const renderSpecificView = () => {
    switch (view) {
      case 'expense':
        return <ExpenseView />;
      case 'journal-entry':
        return <JournalEntryView />;
      case 'chart-of-account':
        return <ChartOfAccountsContent />;
      case 'bank-account':
        return <BankAccountView />;
      case 'bank-deposit':
        return <BankDepositView />;
      case 'credit-note':
        return <CreditNoteView />;
      case 'debit-note':
        return <DebitNoteView />;
      case 'funds-transfer':
        return <FundsTransferView />;
      case 'other-collections':
        return <OtherCollectionsView />;
      case 'other-payments':
        return <OtherPaymentsView />;
      case 'instruments':
        return <InstrumentsView />;
      case 'other-contact-settlement':
        return <OtherContactSettlementView />;
      default:
        return null;
    }
  };

  const specificView = renderSpecificView();
  if (specificView) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-slate-900">Accounting & Finance</h2>
          <Button>
            <Download className="w-4 h-4 mr-2" />
            Export Reports
          </Button>
        </div>

        {/* Financial Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="p-6 border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Revenue</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">$487.5K</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-green-600">+12.5%</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Expenses</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">$342.3K</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingDown className="w-4 h-4 text-red-600" />
                  <span className="text-sm text-red-600">+8.2%</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-red-50 rounded-lg flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Net Profit</p>
                <h3 className="text-3xl font-bold text-green-600 mt-2">$145.2K</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-green-600">+18.3%</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Profit Margin</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">29.8%</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-green-600">+4.1%</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-teal-50 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-teal-600" />
              </div>
            </div>
          </Card>
        </div>

        {/* Specific View Content */}
        {specificView}
      </div>
    );
  }

  // Default tabbed interface for chart-of-accounts, journals, reports, tax
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-slate-900">Accounting & Finance</h2>
        <Button>
          <Download className="w-4 h-4 mr-2" />
          Export Reports
        </Button>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Revenue</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">$487.5K</h3>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+12.5%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Expenses</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">$342.3K</h3>
              <div className="flex items-center gap-1 mt-2">
                <TrendingDown className="w-4 h-4 text-red-600" />
                <span className="text-sm text-red-600">+8.2%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-red-50 rounded-lg flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Net Profit</p>
              <h3 className="text-3xl font-bold text-green-600 mt-2">$145.2K</h3>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+18.3%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Profit Margin</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">29.8%</h3>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+4.1%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-teal-50 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-teal-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <Card className="p-6 border-slate-200">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex items-center justify-between mb-6">
            <TabsList>
              <TabsTrigger value="dashboard">
                <BarChart3 className="w-4 h-4 mr-2" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="coa">
                <FileText className="w-4 h-4 mr-2" />
                Chart of Accounts
              </TabsTrigger>
              <TabsTrigger value="journals">
                <FileText className="w-4 h-4 mr-2" />
                Journals
              </TabsTrigger>
              <TabsTrigger value="reports">
                <BarChart3 className="w-4 h-4 mr-2" />
                Financial Reports
              </TabsTrigger>
              <TabsTrigger value="tax">
                <Calculator className="w-4 h-4 mr-2" />
                Tax Compliance
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="mt-0">
            <DashboardContent />
          </TabsContent>

          {/* Chart of Accounts Tab */}
          <TabsContent value="coa" className="mt-0">
            <ChartOfAccountsContent />
          </TabsContent>

          {/* Journals Tab */}
          <TabsContent value="journals" className="mt-0">
            <JournalsContent />
          </TabsContent>

          {/* Financial Reports Tab */}
          <TabsContent value="reports" className="mt-0">
            <FinancialReportsContent />
          </TabsContent>

          {/* Tax Compliance Tab */}
          <TabsContent value="tax" className="mt-0">
            <TaxComplianceContent />
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};

// Dashboard Content Component
const DashboardContent: React.FC = () => (
  <div className="space-y-6">
    {/* Quick Actions */}
    <div className="grid grid-cols-3 gap-4">
      <Card className="p-4 border-slate-200 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">P&L Statement</p>
            <p className="text-sm text-slate-500">View profit & loss</p>
          </div>
        </div>
      </Card>
      <Card className="p-4 border-slate-200 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">Balance Sheet</p>
            <p className="text-sm text-slate-500">View balance sheet</p>
          </div>
        </div>
      </Card>
      <Card className="p-4 border-slate-200 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">Cash Flow</p>
            <p className="text-sm text-slate-500">View cash flow</p>
          </div>
        </div>
      </Card>
    </div>

    {/* Recent Transactions */}
    <div>
      <h4 className="font-semibold text-slate-900 mb-4">Recent Journal Entries</h4>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Entry No.</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Debit</TableHead>
            <TableHead>Credit</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>2026-01-27</TableCell>
            <TableCell className="font-medium">JE-2026-045</TableCell>
            <TableCell>Sales Revenue - January</TableCell>
            <TableCell>$12,450</TableCell>
            <TableCell>-</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Posted</Badge></TableCell>
          </TableRow>
          <TableRow>
            <TableCell>2026-01-26</TableCell>
            <TableCell className="font-medium">JE-2026-044</TableCell>
            <TableCell>Inventory Purchase</TableCell>
            <TableCell>-</TableCell>
            <TableCell>$8,900</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Posted</Badge></TableCell>
          </TableRow>
          <TableRow>
            <TableCell>2026-01-25</TableCell>
            <TableCell className="font-medium">JE-2026-043</TableCell>
            <TableCell>Payroll - January</TableCell>
            <TableCell>-</TableCell>
            <TableCell>$125,450</TableCell>
            <TableCell><Badge className="bg-yellow-100 text-yellow-700">Draft</Badge></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </div>
);

// Chart of Accounts Content Component
const ChartOfAccountsContent: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-4 flex-1">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input placeholder="Search accounts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
          </div>
          <Select defaultValue="all">
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="asset">Assets</SelectItem>
              <SelectItem value="liability">Liabilities</SelectItem>
              <SelectItem value="equity">Equity</SelectItem>
              <SelectItem value="revenue">Revenue</SelectItem>
              <SelectItem value="expense">Expenses</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Account
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Account</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="accCode">Account Code</Label>
                <Input id="accCode" placeholder="e.g., 1000" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="accName">Account Name</Label>
                <Input id="accName" placeholder="e.g., Cash" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="accType">Account Type</Label>
                <Select>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="asset">Asset</SelectItem>
                    <SelectItem value="liability">Liability</SelectItem>
                    <SelectItem value="equity">Equity</SelectItem>
                    <SelectItem value="revenue">Revenue</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline">Cancel</Button>
              <Button>Add Account</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Account Code</TableHead>
            <TableHead>Account Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Balance</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">1000</TableCell>
            <TableCell>Cash</TableCell>
            <TableCell><Badge variant="secondary">Asset</Badge></TableCell>
            <TableCell>$125,450</TableCell>
            <TableCell>
              <Button variant="ghost" size="sm">Edit</Button>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">1100</TableCell>
            <TableCell>Accounts Receivable</TableCell>
            <TableCell><Badge variant="secondary">Asset</Badge></TableCell>
            <TableCell>$45,200</TableCell>
            <TableCell>
              <Button variant="ghost" size="sm">Edit</Button>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">2000</TableCell>
            <TableCell>Accounts Payable</TableCell>
            <TableCell><Badge className="bg-orange-100 text-orange-700">Liability</Badge></TableCell>
            <TableCell>$32,800</TableCell>
            <TableCell>
              <Button variant="ghost" size="sm">Edit</Button>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">4000</TableCell>
            <TableCell>Sales Revenue</TableCell>
            <TableCell><Badge className="bg-green-100 text-green-700">Revenue</Badge></TableCell>
            <TableCell>$487,500</TableCell>
            <TableCell>
              <Button variant="ghost" size="sm">Edit</Button>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">5000</TableCell>
            <TableCell>Cost of Goods Sold</TableCell>
            <TableCell><Badge className="bg-red-100 text-red-700">Expense</Badge></TableCell>
            <TableCell>$256,300</TableCell>
            <TableCell>
              <Button variant="ghost" size="sm">Edit</Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
};

// Journals Content Component
const JournalsContent: React.FC = () => (
  <div className="space-y-4">
    <div className="flex justify-between">
      <Input placeholder="Search journal entries..." className="w-96" />
      <Dialog>
        <DialogTrigger asChild>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Journal Entry
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Create Journal Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="jeDate">Date</Label>
                <Input id="jeDate" type="date" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="jeRef">Reference</Label>
                <Input id="jeRef" placeholder="JE-2026-XXX" className="mt-1" />
              </div>
            </div>
            <div>
              <Label htmlFor="jeDesc">Description</Label>
              <Input id="jeDesc" placeholder="Enter description" className="mt-1" />
            </div>
            <div>
              <Label>Entry Lines</Label>
              <div className="mt-2 space-y-2">
                <div className="grid grid-cols-4 gap-2 font-medium text-sm text-slate-600">
                  <div>Account</div>
                  <div>Description</div>
                  <div>Debit</div>
                  <div>Credit</div>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1000">1000 - Cash</SelectItem>
                      <SelectItem value="4000">4000 - Revenue</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input placeholder="Line description" />
                  <Input type="number" placeholder="0.00" />
                  <Input type="number" placeholder="0.00" />
                </div>
                <Button variant="outline" size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Line
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline">Save as Draft</Button>
            <Button>Post Entry</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>

    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Entry No.</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Total Debit</TableHead>
          <TableHead>Total Credit</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>2026-01-27</TableCell>
          <TableCell className="font-medium">JE-2026-045</TableCell>
          <TableCell>Sales Revenue - January</TableCell>
          <TableCell>$12,450</TableCell>
          <TableCell>$12,450</TableCell>
          <TableCell><Badge className="bg-green-100 text-green-700">Posted</Badge></TableCell>
          <TableCell>
            <Button variant="ghost" size="sm">View</Button>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>2026-01-26</TableCell>
          <TableCell className="font-medium">JE-2026-044</TableCell>
          <TableCell>Inventory Purchase</TableCell>
          <TableCell>$8,900</TableCell>
          <TableCell>$8,900</TableCell>
          <TableCell><Badge className="bg-green-100 text-green-700">Posted</Badge></TableCell>
          <TableCell>
            <Button variant="ghost" size="sm">View</Button>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
);

// Financial Reports Content Component
const FinancialReportsContent: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-3 gap-4">
      <Card className="p-6 border-slate-200 hover:shadow-lg transition-shadow cursor-pointer">
        <FileText className="w-8 h-8 text-blue-600 mb-3" />
        <h4 className="font-semibold text-slate-900 mb-2">Profit & Loss Statement</h4>
        <p className="text-sm text-slate-600 mb-4">View revenue and expenses</p>
        <Button variant="outline" className="w-full">
          <Download className="w-4 h-4 mr-2" />
          Generate Report
        </Button>
      </Card>

      <Card className="p-6 border-slate-200 hover:shadow-lg transition-shadow cursor-pointer">
        <BarChart3 className="w-8 h-8 text-green-600 mb-3" />
        <h4 className="font-semibold text-slate-900 mb-2">Balance Sheet</h4>
        <p className="text-sm text-slate-600 mb-4">View assets and liabilities</p>
        <Button variant="outline" className="w-full">
          <Download className="w-4 h-4 mr-2" />
          Generate Report
        </Button>
      </Card>

      <Card className="p-6 border-slate-200 hover:shadow-lg transition-shadow cursor-pointer">
        <DollarSign className="w-8 h-8 text-purple-600 mb-3" />
        <h4 className="font-semibold text-slate-900 mb-2">Cash Flow Statement</h4>
        <p className="text-sm text-slate-600 mb-4">Track cash movements</p>
        <Button variant="outline" className="w-full">
          <Download className="w-4 h-4 mr-2" />
          Generate Report
        </Button>
      </Card>
    </div>

    <Card className="p-6 border-slate-200">
      <h4 className="font-semibold text-slate-900 mb-4">Report Parameters</h4>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label>Report Type</Label>
          <Select>
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Select report" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pl">P&L Statement</SelectItem>
              <SelectItem value="bs">Balance Sheet</SelectItem>
              <SelectItem value="cf">Cash Flow</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Start Date</Label>
          <Input type="date" className="mt-1" />
        </div>
        <div>
          <Label>End Date</Label>
          <Input type="date" className="mt-1" />
        </div>
      </div>
    </Card>
  </div>
);

// Tax Compliance Content Component
const TaxComplianceContent: React.FC = () => (
  <div className="space-y-6">
    <Card className="p-6 border-slate-200 bg-gradient-to-br from-purple-50 to-blue-50">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-slate-900">Tax Summary - Q1 2026</h4>
        <Badge className="bg-blue-100 text-blue-700">Current Quarter</Badge>
      </div>
      <div className="grid grid-cols-4 gap-6">
        <div>
          <p className="text-sm text-slate-600">Taxable Revenue</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">$487,500</p>
        </div>
        <div>
          <p className="text-sm text-slate-600">Deductible Expenses</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">$256,300</p>
        </div>
        <div>
          <p className="text-sm text-slate-600">Tax Liability</p>
          <p className="text-2xl font-bold text-red-600 mt-1">$48,750</p>
        </div>
        <div>
          <p className="text-sm text-slate-600">Tax Paid</p>
          <p className="text-2xl font-bold text-green-600 mt-1">$42,000</p>
        </div>
      </div>
    </Card>

    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tax Type</TableHead>
          <TableHead>Period</TableHead>
          <TableHead>Amount Due</TableHead>
          <TableHead>Amount Paid</TableHead>
          <TableHead>Due Date</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell className="font-medium">Sales Tax</TableCell>
          <TableCell>January 2026</TableCell>
          <TableCell>$12,450</TableCell>
          <TableCell>$12,450</TableCell>
          <TableCell>2026-02-15</TableCell>
          <TableCell><Badge className="bg-green-100 text-green-700">Paid</Badge></TableCell>
          <TableCell>
            <Button variant="ghost" size="sm">View</Button>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Income Tax</TableCell>
          <TableCell>Q1 2026</TableCell>
          <TableCell>$36,300</TableCell>
          <TableCell>$29,550</TableCell>
          <TableCell>2026-04-15</TableCell>
          <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
          <TableCell>
            <Button variant="ghost" size="sm">Pay</Button>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
);
