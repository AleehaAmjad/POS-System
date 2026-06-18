import React, { useEffect, useState } from 'react';
import { useAuth, UserRole } from '@/context/AuthContext';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Factory,
  Users,
  DollarSign,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  UserCog,
  ShoppingBag,
  ClipboardList,
  Calculator,
  BarChart3,
  Receipt,
  Landmark,
  Banknote,
  FileCheck,
  FileX,
  ArrowRightLeft,
  HandCoins,
  Wallet,
  CreditCard,
  Calendar,
  Briefcase,
  Clock,
  FileSpreadsheet,
  CheckCircle,
  Shield,
  AlertTriangle,
  History,
  PauseCircle,
} from 'lucide-react';
import { cn } from '@/components/ui/utils';

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[];
  path?: string;
  children?: NavItem[];
}

const navigationItems: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/',
    roles: ['super_admin', 'admin', 'cashier', 'inventory_officer', 'manufacturing_manager'],
  },
  {
    id: 'sales',
    label: 'Sales & POS',
    icon: ShoppingCart,
    roles: ['super_admin', 'admin', 'cashier'],
    children: [
      { id: 'pos', label: 'Point of Sale', icon: ShoppingCart, path: '/pos', roles: ['super_admin', 'admin', 'cashier'] },
      { id: 'sale-history', label: 'Sale History', icon: History, path: '/sale-history', roles: ['super_admin', 'admin', 'cashier'] },
      { id: 'hold-orders', label: 'Hold Orders', icon: PauseCircle, path: '/hold-orders', roles: ['super_admin', 'admin', 'cashier'] },
    ],
  },
  {
    id: 'purchases',
    label: 'Purchases',
    icon: ShoppingBag,
    roles: ['super_admin', 'admin', 'inventory_officer'],
    children: [
      { id: 'purchase-orders', label: 'Purchase Orders', icon: ClipboardList, path: '/purchase-orders', roles: ['super_admin', 'admin', 'inventory_officer'] },
      { id: 'vendors', label: 'Vendors', icon: Users, path: '/vendors', roles: ['super_admin', 'admin', 'inventory_officer'] },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: Package,
    roles: ['super_admin', 'admin', 'inventory_officer'],
    children: [
      { id: 'product-inventory', label: 'Product Inventory', icon: Package, path: '/product-inventory', roles: ['super_admin', 'admin', 'inventory_officer'] },
    ],
  },
  {
    id: 'manufacturing',
    label: 'Manufacturing',
    icon: Factory,
    roles: ['super_admin', 'admin', 'manufacturing_manager'],
    children: [
      { id: 'bom', label: 'Bill of Materials', icon: ClipboardList, path: '/manufacturing/bom', roles: ['super_admin', 'admin', 'manufacturing_manager'] },
      { id: 'production-orders', label: 'Production Orders', icon: Factory, path: '/manufacturing/production-orders', roles: ['super_admin', 'admin', 'manufacturing_manager'] },
      { id: 'work-in-progress', label: 'Work in Progress', icon: BarChart3, path: '/manufacturing/work-in-progress', roles: ['super_admin', 'admin', 'manufacturing_manager'] },
    ],
  },
  {
    id: 'hr',
    label: 'HR & Payroll',
    icon: Users,
    roles: ['super_admin', 'admin', 'hr'],
    children: [
      { id: 'hr-dashboard', label: 'HR Dashboard', icon: FileText, path: '/hr/dashboard', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'employees', label: 'Employees', icon: Users, path: '/hr/employees', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'attendance', label: 'Attendance', icon: ClipboardList, path: '/hr/attendance', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'leave-management', label: 'Leave Management', icon: Calendar, path: '/hr/leaves', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'compensation-structure', label: 'Compensation Structure', icon: Briefcase, path: '/hr/compensation', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'shifts-overtime', label: 'Shifts & Overtime', icon: Clock, path: '/hr/shifts', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'payroll-draft', label: 'Payroll Draft', icon: FileSpreadsheet, path: '/hr/payroll/draft', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'payroll-approval', label: 'Payroll Approval', icon: CheckCircle, path: '/hr/payroll/approval', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'payslips', label: 'Payslips', icon: FileText, path: '/hr/payslips', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'hr-reports', label: 'HR Reports', icon: BarChart3, path: '/hr/reports', roles: ['super_admin', 'admin', 'hr'] },
      { id: 'audit-logs', label: 'Audit Logs', icon: History, path: '/hr/audit', roles: ['super_admin', 'admin', 'hr'] },
    ],
  },
  {
    id: 'accounting',
    label: 'Accounting',
    icon: Calculator,
    roles: ['super_admin', 'admin'],
    children: [
      { id: 'chart-of-accounts', label: 'Chart of Accounts', icon: FileText, path: '/accounting/chart-of-accounts', roles: ['super_admin', 'admin'] },
      { id: 'journals', label: 'Journals', icon: FileText, path: '/accounting/journals', roles: ['super_admin', 'admin'] },
      { id: 'expense', label: 'Expense', icon: Receipt, path: '/accounting/expense', roles: ['super_admin', 'admin'] },
      { id: 'journal-entry', label: 'Journal Entry', icon: FileText, path: '/accounting/journal-entry', roles: ['super_admin', 'admin'] },
      { id: 'bank-account', label: 'Bank Account', icon: Landmark, path: '/accounting/bank-account', roles: ['super_admin', 'admin'] },
      { id: 'bank-deposit', label: 'Bank Deposit', icon: Banknote, path: '/accounting/bank-deposit', roles: ['super_admin', 'admin'] },
      { id: 'credit-note', label: 'Credit Note', icon: FileCheck, path: '/accounting/credit-note', roles: ['super_admin', 'admin'] },
      { id: 'debit-note', label: 'Debit Note', icon: FileX, path: '/accounting/debit-note', roles: ['super_admin', 'admin'] },
      { id: 'funds-transfer', label: 'Funds Transfer', icon: ArrowRightLeft, path: '/accounting/funds-transfer', roles: ['super_admin', 'admin'] },
      { id: 'other-collections', label: 'Other Collections', icon: HandCoins, path: '/accounting/other-collections', roles: ['super_admin', 'admin'] },
      { id: 'other-payments', label: 'Other Payments', icon: Wallet, path: '/accounting/other-payments', roles: ['super_admin', 'admin'] },
      { id: 'instruments', label: 'Instruments', icon: CreditCard, path: '/accounting/instruments', roles: ['super_admin', 'admin'] },
      { id: 'other-contact-settlement', label: 'Other Contact Settlement', icon: DollarSign, path: '/accounting/other-contact-settlement', roles: ['super_admin', 'admin'] },
      { id: 'reports', label: 'Financial Reports', icon: BarChart3, path: '/accounting/reports', roles: ['super_admin', 'admin'] },
    ],
  },
  {
    id: 'tax',
    label: 'Tax & Compliance',
    icon: FileText,
    roles: ['super_admin', 'admin', 'tax'],
    children: [
      { id: 'tax-dashboard', label: 'Tax Dashboard', icon: FileText, path: '/tax/dashboard', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'tax-configuration', label: 'Tax Configuration', icon: Settings, path: '/tax/configuration', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'product-tax-mapping', label: 'Product Tax Mapping', icon: Package, path: '/tax/product-mapping', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'payroll-tax', label: 'Payroll Tax', icon: DollarSign, path: '/tax/payroll-tax', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'sales-tax-summary', label: 'Sales Tax Summary', icon: Receipt, path: '/tax/sales-summary', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'monthly-tax-report', label: 'Monthly Tax Report', icon: FileText, path: '/tax/monthly-report', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'payroll-tax-report', label: 'Payroll Tax Report', icon: FileSpreadsheet, path: '/tax/payroll-report', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'annual-tax-return', label: 'Annual Tax Return', icon: FileCheck, path: '/tax/annual-return', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'fbr-filing', label: 'FBR Filing', icon: Shield, path: '/tax/fbr-filing', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'tax-alerts', label: 'Tax Alerts', icon: AlertTriangle, path: '/tax/alerts', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'compliance-history', label: 'Compliance History', icon: History, path: '/tax/compliance-history', roles: ['super_admin', 'admin', 'tax'] },
      { id: 'tax-audit-logs', label: 'Tax Audit Logs', icon: ClipboardList, path: '/tax/audit', roles: ['super_admin', 'admin', 'tax'] },
    ],
  },
  {
    id: 'users',
    label: 'User Management',
    icon: UserCog,
    path: '/users',
    roles: ['super_admin', 'admin'],
  },
  {
    id: 'employee-portal',
    label: 'Employee Portal',
    icon: UserCog,
    path: '/hr/self-service',
    roles: ['employee', 'cashier', 'hr', 'tax'],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    roles: ['super_admin', 'admin'],
  },
];

const parentNavIdByChildView: Record<string, string> = {
  '/pos': 'sales',
  '/sale-history': 'sales',
  '/hold-orders': 'sales',
  '/purchase-orders': 'purchases',
  '/vendors': 'purchases',
  '/product-inventory': 'inventory',
  '/hr/dashboard': 'hr',
  '/hr/employees': 'hr',
  '/hr/attendance': 'hr',
  '/hr/leaves': 'hr',
  '/hr/compensation': 'hr',
  '/hr/shifts': 'hr',
  '/hr/payroll/draft': 'hr',
  '/hr/payroll/approval': 'hr',
  '/hr/payslips': 'hr',
  '/hr/reports': 'hr',
  '/hr/audit': 'hr',
  '/tax/dashboard': 'tax',
  '/tax/configuration': 'tax',
  '/tax/product-mapping': 'tax',
  '/tax/payroll-tax': 'tax',
  '/tax/sales-summary': 'tax',
  '/tax/monthly-report': 'tax',
  '/tax/payroll-report': 'tax',
  '/tax/annual-return': 'tax',
  '/tax/fbr-filing': 'tax',
  '/tax/alerts': 'tax',
  '/tax/compliance-history': 'tax',
  '/tax/audit': 'tax',
  '/manufacturing/bom': 'manufacturing',
  '/manufacturing/production-orders': 'manufacturing',
  '/manufacturing/work-in-progress': 'manufacturing',
  '/accounting/chart-of-accounts': 'accounting',
  '/accounting/journals': 'accounting',
  '/accounting/expense': 'accounting',
  '/accounting/journal-entry': 'accounting',
  '/accounting/bank-account': 'accounting',
  '/accounting/bank-deposit': 'accounting',
  '/accounting/credit-note': 'accounting',
  '/accounting/debit-note': 'accounting',
  '/accounting/funds-transfer': 'accounting',
  '/accounting/other-collections': 'accounting',
  '/accounting/other-payments': 'accounting',
  '/accounting/instruments': 'accounting',
  '/accounting/other-contact-settlement': 'accounting',
  '/accounting/reports': 'accounting',
};

export const Sidebar: React.FC<SidebarProps> = ({ currentPath, onNavigate }) => {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  useEffect(() => {
    const parentId = parentNavIdByChildView[currentPath];
    if (parentId) {
      setExpandedItems((prev) => (prev.includes(parentId) ? prev : [...prev, parentId]));
    }
  }, [currentPath]);

  const toggleExpanded = (id: string) => {
    setExpandedItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredNavItems = navigationItems.filter((item) =>
    item.roles.includes(user?.role as UserRole)
  );

  const renderNavItem = (item: NavItem, depth: number = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.id);
    const isActive = item.path === currentPath;

    const filteredChildren = item.children?.filter((child) =>
      child.roles.includes(user?.role as UserRole)
    );

    const childIsActive = Boolean(
      hasChildren && filteredChildren?.some((c) => c.path === currentPath)
    );

    return (
      <div key={item.id}>
        <button
          onClick={() => {
            if (hasChildren) {
              toggleExpanded(item.id);
            } else if (item.path) {
              onNavigate(item.path);
            }
          }}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
            depth > 0 && 'ml-2 border-l-2 pl-3',
            depth > 0 && isActive && 'border-blue-600 bg-blue-50 text-blue-700',
            depth > 0 && !isActive && 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900',
            depth === 0 && isActive && !hasChildren && 'bg-blue-50 text-blue-700',
            depth === 0 && !isActive && !childIsActive && 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
            depth === 0 && childIsActive && !isActive && hasChildren && 'text-slate-700 bg-slate-50/80'
          )}
        >
          <item.icon className="w-5 h-5 flex-shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left text-sm font-medium">{item.label}</span>
              {hasChildren && (
                <ChevronRight
                  className={cn(
                    'w-4 h-4 transition-transform',
                    isExpanded && 'rotate-90'
                  )}
                />
              )}
            </>
          )}
        </button>
        {!collapsed && hasChildren && isExpanded && filteredChildren && (
          <div className="mt-1 space-y-1">
            {filteredChildren.map((child) => renderNavItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        'h-screen bg-white border-r border-slate-200 flex flex-col transition-all duration-300',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-teal-500 rounded-lg flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-slate-900">Vv POS</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="w-5 h-5 text-slate-600" />
          ) : (
            <ChevronLeft className="w-5 h-5 text-slate-600" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {filteredNavItems.map((item) => renderNavItem(item))}
      </nav>

      {/* User info */}
      {!collapsed && user && (
        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-teal-500 rounded-full flex items-center justify-center">
              <span className="text-sm font-semibold text-white">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-slate-900 truncate">{user.name}</div>
              <div className="text-xs text-slate-500 truncate capitalize">
                {user.role.replace('_', ' ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};