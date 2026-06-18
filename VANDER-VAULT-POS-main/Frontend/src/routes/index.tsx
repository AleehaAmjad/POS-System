import React from 'react';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import App from '@/routes/App';
import { SuperAdminDashboard } from '@/pages/dashboards/SuperAdminDashboard';
import { CashierDashboard } from '@/pages/dashboards/CashierDashboard';
import { InventoryOfficerDashboard } from '@/pages/dashboards/InventoryOfficerDashboard';
import { useAuth } from '@/context/AuthContext';
import HRDashboard from '@/pages/hr/HRDashboard';
import EmployeeList from '@/pages/hr/EmployeeList';
import PayrollDraft from '@/pages/hr/PayrollDraft';
import TaxDashboard from '@/pages/tax/TaxDashboard';
import MonthlyTaxReport from '@/pages/tax/MonthlyTaxReport';
import AddEditEmployee from '@/pages/hr/AddEditEmployee';
import EmployeeProfile from '@/pages/hr/EmployeeProfile';
import EmployeeSelfService from '@/pages/hr/EmployeeSelfService';
import PayrollApproval from '@/pages/hr/PayrollApproval';
import LeaveManagement from '@/pages/hr/LeaveManagement';
import AttendanceManagement from '@/pages/hr/AttendanceManagement';
import CompensationStructure from '@/pages/hr/CompensationStructure';
import ShiftOvertimeSetup from '@/pages/hr/ShiftOvertimeSetup';
import PayslipViewer from '@/pages/hr/PayslipViewer';
import HRReports from '@/pages/hr/HRReports';
import HRAuditLogs from '@/pages/hr/HRAuditLogs';
import TaxConfiguration from '@/pages/tax/TaxConfiguration';
import ProductTaxMapping from '@/pages/tax/ProductTaxMapping';
import PayrollTaxManagement from '@/pages/tax/PayrollTaxManagement';
import SalesTaxSummary from '@/pages/tax/SalesTaxSummary';
import PayrollTaxReport from '@/pages/tax/PayrollTaxReport';
import AnnualTaxReturn from '@/pages/tax/AnnualTaxReturn';
import FBRFiling from '@/pages/tax/FBRFiling';
import TaxAlerts from '@/pages/tax/TaxAlerts';
import TaxAuditLogs from '@/pages/tax/TaxAuditLogs';
import ComplianceHistory from '@/pages/tax/ComplianceHistory';
import { POSModule } from '@/components/modules/POSModule';
import { PurchaseModule } from '@/components/modules/PurchaseModule';
import { InventoryModule } from '@/components/modules/InventoryModule';
import { ManufacturingModule } from '@/components/modules/ManufacturingModule';
import { AccountingModule } from '@/components/modules/AccountingModule';
import { UserManagementModule } from '@/components/modules/UserManagementModule';

const DashboardSwitcher: React.FC = () => {
    const { user } = useAuth();
    if (user?.role === 'cashier') {
        return <CashierDashboard />;
    }
    if (user?.role === 'inventory_officer') {
        return <InventoryOfficerDashboard />;
    }
    if (user?.role === 'employee') {
        return <Navigate to="/hr/self-service" replace />;
    }
    return <SuperAdminDashboard />;
};

export const router = createBrowserRouter([
    {
        path: '/',
        element: <App />,
        children: [
            {
                index: true,
                element: <DashboardSwitcher />,
            },
            {
                path: 'hr/dashboard',
                element: <HRDashboard />,
            },
            {
                path: 'hr/employees',
                element: <EmployeeList />,
            },
            {
                path: 'hr/employees/add',
                element: <AddEditEmployee />,
            },
            {
                path: 'hr/employees/:id',
                element: <EmployeeProfile />,
            },
            {
                path: 'hr/employees/edit/:id',
                element: <AddEditEmployee />,
            },
            {
                path: 'hr/payroll/draft',
                element: <PayrollDraft />,
            },
            {
                path: 'hr/payroll/approval',
                element: <PayrollApproval />,
            },
            {
                path: 'hr/leaves',
                element: <LeaveManagement />,
            },
            {
                path: 'hr/attendance',
                element: <AttendanceManagement />,
            },
            {
                path: 'hr/compensation',
                element: <CompensationStructure />,
            },
            {
                path: 'hr/shifts',
                element: <ShiftOvertimeSetup />,
            },
            {
                path: 'hr/payslips',
                element: <PayslipViewer />,
            },
            {
                path: 'hr/self-service',
                element: <EmployeeSelfService />,
            },
            {
                path: 'hr/reports',
                element: <HRReports />,
            },
            {
                path: 'hr/audit',
                element: <HRAuditLogs />,
            },
            {
                path: 'tax/dashboard',
                element: <TaxDashboard />,
            },
            {
                path: 'tax/monthly-report',
                element: <MonthlyTaxReport />,
            },
            {
                path: 'tax/configuration',
                element: <TaxConfiguration />,
            },
            {
                path: 'tax/product-mapping',
                element: <ProductTaxMapping />,
            },
            {
                path: 'tax/payroll-tax',
                element: <PayrollTaxManagement />,
            },
            {
                path: 'tax/sales-summary',
                element: <SalesTaxSummary />,
            },
            {
                path: 'tax/payroll-report',
                element: <PayrollTaxReport />,
            },
            {
                path: 'tax/annual-return',
                element: <AnnualTaxReturn />,
            },
            {
                path: 'tax/fbr-filing',
                element: <FBRFiling />,
            },
            {
                path: 'tax/alerts',
                element: <TaxAlerts />,
            },
            {
                path: 'tax/audit',
                element: <TaxAuditLogs />,
            },
            {
                path: 'tax/compliance-history',
                element: <ComplianceHistory />,
            },
            {
                path: 'pos',
                element: <POSModule activeView="pos" />,
            },
            {
                path: 'sale-history',
                element: <POSModule activeView="sale-history" />,
            },
            {
                path: 'hold-orders',
                element: <POSModule activeView="hold-orders" />,
            },
            {
                path: 'purchase-orders',
                element: <PurchaseModule activeView="purchase-orders" />,
            },
            {
                path: 'vendors',
                element: <PurchaseModule activeView="vendors" />,
            },
            {
                path: 'product-inventory',
                element: <InventoryModule />,
            },
            {
                path: 'manufacturing/bom',
                element: <ManufacturingModule />,
            },
            {
                path: 'manufacturing/production-orders',
                element: <ManufacturingModule />,
            },
            {
                path: 'manufacturing/work-in-progress',
                element: <ManufacturingModule activeView="wip" />,
            },
            {
                path: 'accounting/chart-of-accounts',
                element: <AccountingModule view="chart-of-account" />,
            },
            {
                path: 'accounting/journals',
                element: <AccountingModule view="journal-entry" />,
            },
            {
                path: 'accounting/expense',
                element: <AccountingModule view="expense" />,
            },
            {
                path: 'accounting/journal-entry',
                element: <AccountingModule view="journal-entry" />,
            },
            {
                path: 'accounting/bank-account',
                element: <AccountingModule view="bank-account" />,
            },
            {
                path: 'accounting/bank-deposit',
                element: <AccountingModule view="bank-deposit" />,
            },
            {
                path: 'accounting/credit-note',
                element: <AccountingModule view="credit-note" />,
            },
            {
                path: 'accounting/debit-note',
                element: <AccountingModule view="debit-note" />,
            },
            {
                path: 'accounting/funds-transfer',
                element: <AccountingModule view="funds-transfer" />,
            },
            {
                path: 'accounting/other-collections',
                element: <AccountingModule view="other-collections" />,
            },
            {
                path: 'accounting/other-payments',
                element: <AccountingModule view="other-payments" />,
            },
            {
                path: 'accounting/instruments',
                element: <AccountingModule view="instruments" />,
            },
            {
                path: 'accounting/other-contact-settlement',
                element: <AccountingModule view="other-contact-settlement" />,
            },
            {
                path: 'accounting/reports',
                element: <AccountingModule />,
            },
            {
                path: 'users',
                element: <UserManagementModule />,
            },
            {
                path: '*',
                element: <Navigate to="/" replace />,
            },
        ],
    },
]);

export const RouterApp: React.FC = () => {
    return <RouterProvider router={router} />;
};
