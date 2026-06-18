import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ShieldCheck, Zap, BarChart3, Boxes, Users, FileCheck2 } from 'lucide-react';

export const AboutSection: React.FC = () => {
  const strengths = [ 
    {
      icon: ShieldCheck,
      title: 'Secure Role-Based Access',
      description:
        'Each user sees only the modules and actions allowed for their role, improving security and reducing mistakes.',
    },
    {
      icon: Zap,
      title: 'Integrated End-to-End Workflow',
      description:
        'Sales, inventory, manufacturing, HR, accounting, and tax operate in one connected system.',
    },
    {
      icon: BarChart3,
      title: 'Real-Time Visibility',
      description:
        'Dashboards and reporting provide timely insights for operations, finance, stock, and performance.',
    },
    {
      icon: Boxes,
      title: 'Scalable Business Operations',
      description:
        'Supports growth from small teams to multi-branch operations with structured process controls.',
    },
    {
      icon: Users,
      title: 'Team Collaboration Ready',
      description:
        'Modules are organized for different departments while keeping a shared source of business data.',
    },
    {
      icon: FileCheck2,
      title: 'Compliance-Oriented',
      description:
        'Built to support tax documentation, audit trails, and business recordkeeping requirements.',
    },
  ];

  return (
    <section id="about" className="scroll-mt-24 bg-white py-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 text-center">
          <Badge className="mb-4 border-blue-200 bg-blue-50 text-blue-700">About Us</Badge>
          <h2 className="mb-4 text-4xl font-bold text-slate-900">What This System Does</h2>
          <p className="mx-auto max-w-3xl text-lg text-slate-600">
            VendorVault POS is an integrated business management platform that unifies day-to-day
            operations across sales, inventory, manufacturing, HR, accounting, and tax compliance.
          </p>
        </div>

        <Card className="mb-8 border-slate-200 p-8">
          <h3 className="mb-4 text-2xl font-semibold text-slate-900">Core Purpose</h3>
          <p className="leading-7 text-slate-700">
            The system is designed to replace disconnected tools with one reliable platform. It helps
            organizations track transactions, manage stock, monitor production, handle employee
            processes, and maintain financial control with better accuracy and faster decision-making.
          </p>
        </Card>

        <div className="mb-6">
          <h3 className="text-center text-2xl font-semibold text-slate-900">System Strengths</h3>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {strengths.map((item, index) => (
            <Card key={index} className="border-slate-200 p-6">
              <item.icon className="mb-3 h-8 w-8 text-blue-600" />
              <h4 className="mb-2 text-lg font-semibold text-slate-900">{item.title}</h4>
              <p className="text-slate-600">{item.description}</p>
            </Card>
          ))}
        </div>

      </div>
    </section>
  );
};
