import React, { useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Plus, Users, DollarSign, FileText, Clock } from 'lucide-react';

export const HRPayrollModule: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'dashboard' | 'employees' | 'payroll' | 'tax' | 'compliance'>('dashboard');

    const tabs = [
        { id: 'dashboard', label: 'Dashboard', icon: FileText },
        { id: 'employees', label: 'Employees', icon: Users },
        { id: 'payroll', label: 'Payroll', icon: DollarSign },
        { id: 'tax', label: 'Tax', icon: Clock },
        { id: 'compliance', label: 'Compliance', icon: FileText },
    ];

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-gray-900">HR & Payroll Module</h1>
                <p className="text-gray-600 mt-2">Manage HR, Payroll, Tax & Compliance</p>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-gray-200">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`flex items-center gap-2 px-4 py-2 border-b-2 transition-colors ${activeTab === tab.id
                                    ? 'border-blue-500 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                }`}
                        >
                            <Icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Content */}
            <div>
                {activeTab === 'dashboard' && <DashboardView />}
                {activeTab === 'employees' && <EmployeesView />}
                {activeTab === 'payroll' && <PayrollView />}
                {activeTab === 'tax' && <TaxView />}
                {activeTab === 'compliance' && <ComplianceView />}
            </div>
        </div>
    );
};

const DashboardView: React.FC = () => (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-6">
            <div className="text-sm text-gray-600">Total Employees</div>
            <div className="text-3xl font-bold text-gray-900 mt-2">234</div>
            <div className="text-xs text-green-600 mt-2">↑ 12 this month</div>
        </Card>
        <Card className="p-6">
            <div className="text-sm text-gray-600">Payroll Status</div>
            <div className="text-3xl font-bold text-gray-900 mt-2">Processing</div>
            <div className="text-xs text-blue-600 mt-2">Dec 2024</div>
        </Card>
        <Card className="p-6">
            <div className="text-sm text-gray-600">Tax Compliance</div>
            <Badge variant="default" className="mt-2">Compliant</Badge>
            <div className="text-xs text-gray-600 mt-2">All filings current</div>
        </Card>
        <Card className="p-6">
            <div className="text-sm text-gray-600">Pending Actions</div>
            <div className="text-3xl font-bold text-orange-600 mt-2">8</div>
            <div className="text-xs text-orange-600 mt-2">Leave requests</div>
        </Card>
    </div>
);

const EmployeesView: React.FC = () => (
    <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Employee Management</h3>
            <Button className="gap-2">
                <Plus className="w-4 h-4" /> Add Employee
            </Button>
        </div>
        <div className="text-gray-600 text-center py-8">
            Employee list will be displayed here. Full screens coming soon.
        </div>
    </Card>
);

const PayrollView: React.FC = () => (
    <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Payroll Management</h3>
            <Button>Process Payroll</Button>
        </div>
        <div className="text-gray-600 text-center py-8">
            Payroll processing interface coming soon. Import your detailed payroll screens here.
        </div>
    </Card>
);

const TaxView: React.FC = () => (
    <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Tax Management</h3>
            <Button>Configure Tax</Button>
        </div>
        <div className="text-gray-600 text-center py-8">
            Tax configuration and monitoring coming soon.
        </div>
    </Card>
);

const ComplianceView: React.FC = () => (
    <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Compliance Tracking</h3>
            <Button>View Reports</Button>
        </div>
        <div className="text-gray-600 text-center py-8">
            Compliance history and audit logs coming soon.
        </div>
    </Card>
);
