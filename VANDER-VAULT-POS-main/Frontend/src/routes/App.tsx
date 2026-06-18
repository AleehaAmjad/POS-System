import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LandingPage } from '@/pages/landing/LandingPage';
import { LoginForm } from '@/components/common/auth/LoginForm';
import { RegisterForm } from '@/components/common/auth/RegisterForm';
import { ForgotPasswordForm } from '@/components/common/auth/ForgotPasswordForm';
import { ResetPasswordForm } from '@/components/common/auth/ResetPasswordForm';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/components/ui/utils';

type AuthView = 'landing' | 'login' | 'register' | 'forgot-password' | 'reset-password';

const POS_FAMILY_VIEWS = ['pos', 'sale-history', 'hold-orders'] as const;

const AppContent: React.FC = () => {
  const { isAuthenticated, user, login, register } = useAuth();
  const [authView, setAuthView] = useState<AuthView>('landing');
  const [resetUid, setResetUid] = useState('');
  const [resetToken, setResetToken] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const uid = params.get('uid');
    const token = params.get('token');
    if (uid && token) {
      setResetUid(uid);
      setResetToken(token);
      setAuthView('reset-password');
    }
  }, []);

  const clearResetQuery = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('uid');
    url.searchParams.delete('token');
    window.history.replaceState({}, '', url.pathname + url.search);
    setResetUid('');
    setResetToken('');
  };

  const goToLanding = () => {
    clearResetQuery();
    setAuthView('landing');
  };

  // Auth view handlers
  if (!isAuthenticated) {
    if (authView === 'login') {
      return (
        <LoginForm
          onLogin={login}
          onSwitchToRegister={() => setAuthView('register')}
          onForgotPassword={() => setAuthView('forgot-password')}
          onBackToHome={goToLanding}
        />
      );
    }

    if (authView === 'register') {
      return (
        <RegisterForm
          onRegister={register}
          onSwitchToLogin={() => setAuthView('login')}
          onBackToHome={goToLanding}
        />
      );
    }

    if (authView === 'forgot-password') {
      return (
        <ForgotPasswordForm
          onBack={() => setAuthView('login')}
          onBackToHome={goToLanding}
        />
      );
    }

    if (authView === 'reset-password' && resetUid && resetToken) {
      return (
        <ResetPasswordForm
          uid={resetUid}
          token={resetToken}
          onDone={() => {
            clearResetQuery();
            setAuthView('login');
          }}
        />
      );
    }

    return (
      <LandingPage
        onLogin={() => setAuthView('login')}
        onRegister={() => setAuthView('register')}
      />
    );
  }

  const currentPath = location.pathname;

  const getViewInfo = (path: string) => {
    const viewMap: Record<string, { title: string; breadcrumbs: string[] }> = {
      '/': { title: 'Dashboard', breadcrumbs: ['Home', 'Dashboard'] },
      '/hr/dashboard': { title: 'HR Dashboard', breadcrumbs: ['HR', 'Dashboard'] },
      '/hr/employees': { title: 'Employees', breadcrumbs: ['HR', 'Employees'] },
      '/hr/payroll/draft': { title: 'Payroll Draft', breadcrumbs: ['HR', 'Payroll Draft'] },
      '/hr/payroll/approval': { title: 'Payroll Approval', breadcrumbs: ['HR', 'Payroll Approval'] },
      '/hr/attendance': { title: 'Attendance', breadcrumbs: ['HR', 'Attendance'] },
      '/hr/leaves': { title: 'Leave Management', breadcrumbs: ['HR', 'Leave Management'] },
      '/hr/compensation': { title: 'Compensation Structure', breadcrumbs: ['HR', 'Compensation'] },
      '/hr/shifts': { title: 'Shifts & Overtime', breadcrumbs: ['HR', 'Shifts & Overtime'] },
      '/hr/payslips': { title: 'Payslips', breadcrumbs: ['HR', 'Payslips'] },
      '/hr/reports': { title: 'HR Reports', breadcrumbs: ['HR', 'Reports'] },
      '/hr/audit': { title: 'HR Audit Logs', breadcrumbs: ['HR', 'Audit Logs'] },
      '/hr/self-service': { title: 'Employee Self Service Portal', breadcrumbs: ['HR', 'Employee Portal'] },
      '/tax/dashboard': { title: 'Tax Dashboard', breadcrumbs: ['Tax', 'Dashboard'] },
      '/tax/monthly-report': { title: 'Monthly Tax Report', breadcrumbs: ['Tax', 'Monthly Tax Report'] },
      '/tax/configuration': { title: 'Tax Configuration', breadcrumbs: ['Tax', 'Configuration'] },
      '/tax/product-mapping': { title: 'Product Tax Mapping', breadcrumbs: ['Tax', 'Product Tax Mapping'] },
      '/tax/payroll-tax': { title: 'Payroll Tax', breadcrumbs: ['Tax', 'Payroll Tax'] },
      '/tax/sales-summary': { title: 'Sales Tax Summary', breadcrumbs: ['Tax', 'Sales Tax Summary'] },
      '/tax/payroll-report': { title: 'Payroll Tax Report', breadcrumbs: ['Tax', 'Payroll Tax Report'] },
      '/tax/annual-return': { title: 'Annual Tax Return', breadcrumbs: ['Tax', 'Annual Return'] },
      '/tax/fbr-filing': { title: 'FBR Filing', breadcrumbs: ['Tax', 'FBR Filing'] },
      '/tax/alerts': { title: 'Tax Alerts', breadcrumbs: ['Tax', 'Tax Alerts'] },
      '/tax/audit': { title: 'Tax Audit Logs', breadcrumbs: ['Tax', 'Audit Logs'] },
      '/tax/compliance-history': { title: 'Compliance History', breadcrumbs: ['Tax', 'Compliance History'] },
    };

    return viewMap[path] || { title: 'Dashboard', breadcrumbs: ['Home', 'Dashboard'] };
  };

  const { title, breadcrumbs } = getViewInfo(currentPath);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar currentPath={currentPath} onNavigate={(path) => navigate(path)} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title={title} breadcrumbs={breadcrumbs} />
        <main
          className={cn(
            'flex-1 min-h-0',
            POS_FAMILY_VIEWS.includes(currentPath as (typeof POS_FAMILY_VIEWS)[number])
              ? 'overflow-hidden p-4 md:p-5'
              : 'overflow-y-auto p-6'
          )}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};

// Placeholder component for views not fully implemented
const PlaceholderView: React.FC<{ title: string }> = ({ title }) => {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="text-center">
        <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="text-5xl">🚀</span>
        </div>
        <h2 className="text-3xl font-bold text-slate-900 mb-2">{title}</h2>
        <p className="text-slate-600 mb-6">This module is part of the comprehensive POS system</p>
        <div className="flex gap-4 justify-center">
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <p className="text-sm text-slate-600">Full implementation includes:</p>
            <ul className="text-sm text-slate-700 mt-2 space-y-1 text-left">
              <li>✓ CRUD Operations</li>
              <li>✓ Advanced Filtering</li>
              <li>✓ Export/Import</li>
              <li>✓ Real-time Updates</li>
              <li>✓ Role-based Access</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <Toaster />
    </AuthProvider>
  );
}