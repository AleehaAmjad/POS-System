import React from 'react';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Card } from '@/app/components/ui/card';
import { ShieldCheck, Zap, BarChart3, Boxes, Users, FileCheck2 } from 'lucide-react';
import { SecondaryNavBar } from '@/components/landing/SecondaryNavBar';

interface AboutUsPageProps {
  onOpenLanding: () => void;
  onOpenAbout: () => void;
  onOpenUserManual: () => void;
  onOpenContact: () => void;
}

export const AboutUsPage: React.FC<AboutUsPageProps> = ({
  onOpenLanding,
  onOpenAbout,
  onOpenUserManual,
  onOpenContact,
}) => {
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
    <section id="about" className="min-h-screen bg-white">
      <SecondaryNavBar
        active="about"
        onOpenLanding={onOpenLanding}
        onOpenAbout={onOpenAbout}
        onOpenUserManual={onOpenUserManual}
        onOpenContact={onOpenContact}
      />

      <div className="pt-24 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-blue-50 text-blue-700 border-blue-200">About Us</Badge>
          <h2 className="text-4xl font-bold text-slate-900 mb-4">What This System Does</h2>
          <p className="text-lg text-slate-600 max-w-3xl mx-auto">
            VendorVault POS is an integrated business management platform that unifies day-to-day
            operations across sales, inventory, manufacturing, HR, accounting, and tax compliance.
          </p>
        </div>

        <Card className="p-8 border-slate-200 mb-8">
          <h3 className="text-2xl font-semibold text-slate-900 mb-4">Core Purpose</h3>
          <p className="text-slate-700 leading-7">
            The system is designed to replace disconnected tools with one reliable platform. It helps
            organizations track transactions, manage stock, monitor production, handle employee
            processes, and maintain financial control with better accuracy and faster decision-making.
          </p>
        </Card>

        <div className="mb-6">
          <h3 className="text-2xl font-semibold text-slate-900 text-center">System Strengths</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {strengths.map((item, index) => (
            <Card key={index} className="p-6 border-slate-200">
              <item.icon className="w-8 h-8 text-blue-600 mb-3" />
              <h4 className="text-lg font-semibold text-slate-900 mb-2">{item.title}</h4>
              <p className="text-slate-600">{item.description}</p>
            </Card>
          ))}
        </div>

        <div className="flex justify-center mt-12">
          <Button size="lg" onClick={onOpenContact} className="px-10">
            Contact Us
          </Button>
        </div>
      </div>
      </div>
    </section>
  );
};
