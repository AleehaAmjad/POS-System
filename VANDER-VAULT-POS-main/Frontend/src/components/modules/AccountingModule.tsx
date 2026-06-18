import React, { useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Download, BarChart3, FileText, Calculator } from 'lucide-react';
import { ExpenseView } from './accounting/ExpenseView';
import { JournalEntryView } from './accounting/JournalEntryView';
import { ChartOfAccountsApi } from './accounting/ChartOfAccountsApi';
import { JournalsApi } from './accounting/JournalsApi';
import { LedgersApi } from './accounting/LedgersApi';
import { FinancialReportsApi } from './accounting/FinancialReportsApi';
import { AccountingDashboard } from './accounting/AccountingDashboard';
import { BankAccountView } from './accounting/BankAccountView';
import { BankDepositView } from './accounting/BankDepositView';
import { CreditNoteView } from './accounting/CreditNoteView';
import { DebitNoteView } from './accounting/DebitNoteView';
import { FundsTransferView } from './accounting/FundsTransferView';
import { OtherCollectionsView } from './accounting/OtherCollectionsView';
import { OtherPaymentsView } from './accounting/OtherPaymentsView';
import { InstrumentsView } from './accounting/InstrumentsView';
import { OtherContactSettlementView } from './accounting/OtherContactSettlementView';
import { TrialBalanceSummaryCards } from './accounting/TrialBalanceSummaryCards';
import { exportFinancialReportsCsv } from '@/services/accountingService';

interface AccountingModuleProps {
  view?: string;
}

export const AccountingModule: React.FC<AccountingModuleProps> = ({ view }) => {
  const location = useLocation();
  const exportHandlerRef = useRef<(() => void) | null>(null);
  const defaultTab = location.pathname.includes('/accounting/reports') ? 'reports' : 'dashboard';

  const handleExportReports = () => {
    if (exportHandlerRef.current) {
      exportHandlerRef.current();
      return;
    }
    void exportFinancialReportsCsv().catch(() => {
      toast.error('No report data available. Please refresh reports first.');
    });
  };

  const renderSpecificView = () => {
    switch (view) {
      case 'expense':
        return <ExpenseView />;
      case 'journal-entry':
        return <JournalEntryView />;
      case 'journals':
        return <JournalsApi />;
      case 'ledger':
        return <LedgersApi />;
      case 'chart-of-account':
        return <ChartOfAccountsApi />;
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
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-slate-900">Accounting & Finance</h2>
          <Button type="button" variant="outline" onClick={handleExportReports}>
            <Download className="w-4 h-4 mr-2" />
            Export Reports
          </Button>
        </div>
        <TrialBalanceSummaryCards />
        {specificView}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-slate-900">Accounting & Finance</h2>
        <Button type="button" variant="outline" onClick={handleExportReports}>
          <Download className="w-4 h-4 mr-2" />
          Export Reports
        </Button>
      </div>

      <TrialBalanceSummaryCards />

      <Card className="p-6 border-slate-200">
        <Tabs key={defaultTab} defaultValue={defaultTab}>
          <TabsList className="mb-6 flex-wrap h-auto">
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
            {/*<TabsTrigger value="tax">
              <Calculator className="w-4 h-4 mr-2" />
              Tax Compliance
            </TabsTrigger>*/}
          </TabsList>

          <TabsContent value="dashboard" className="mt-0">
            <AccountingDashboard />
          </TabsContent>
          <TabsContent value="coa" className="mt-0">
            <ChartOfAccountsApi />
          </TabsContent>
          <TabsContent value="journals" className="mt-0">
            <JournalsApi />
          </TabsContent>
          <TabsContent value="reports" className="mt-0" forceMount>
            <FinancialReportsApi exportHandlerRef={exportHandlerRef} />
          </TabsContent>
          <TabsContent value="tax" className="mt-0">
            <TaxCompliancePlaceholder />
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};

const TaxCompliancePlaceholder: React.FC = () => (
  <Card className="p-6 border-slate-200">
  {/* <p className="text-sm text-slate-600">
      Tax compliance is managed in the Tax & Compliance module. Accounting provides GL totals used for reporting.
    </p> */}
  </Card>
);
