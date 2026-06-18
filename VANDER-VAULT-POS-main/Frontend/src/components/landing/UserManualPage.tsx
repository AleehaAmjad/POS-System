import React from 'react';
import { Badge } from '@/app/components/ui/badge';
import { Card } from '@/app/components/ui/card';
import { SecondaryNavBar } from '@/components/landing/SecondaryNavBar';

interface UserManualPageProps {
  onOpenLanding: () => void;
  onOpenAbout: () => void;
  onOpenUserManual: () => void;
  onOpenContact: () => void;
}

export const UserManualPage: React.FC<UserManualPageProps> = ({
  onOpenLanding,
  onOpenAbout,
  onOpenUserManual,
  onOpenContact,
}) => {
  const steps = [
    'Open the landing page of VendorVault POS.',
    'Read the overview to understand available modules and features.',
    'Select Get Started from the landing flow.',
    'The system requests admin approval for onboarding.',
    'The user enters contact details required by the onboarding form.',
    'Submitted contact information is shared with the admin for verification.',
    'Admin reviews the request and confirms access eligibility.',
    'After approval, login credentials and role access are provided to the user.',
    'The user signs in and starts using assigned modules.',
  ];

  return (
    <section id="user-manual" className="min-h-screen bg-slate-50">
      <SecondaryNavBar
        active="user-manual"
        onOpenLanding={onOpenLanding}
        onOpenAbout={onOpenAbout}
        onOpenUserManual={onOpenUserManual}
        onOpenContact={onOpenContact}
      />

      <div className="pt-24 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-teal-50 text-teal-700 border-teal-200">User Manual</Badge>
          <h2 className="text-4xl font-bold text-slate-900 mb-4">Getting Started Process</h2>
          <p className="text-lg text-slate-600 max-w-3xl mx-auto">
            This page documents how a user enters the system from the landing page through admin
            approval and contact submission. It is a process reference only.
          </p>
        </div>

        <Card className="p-8 border-slate-200">
          <h3 className="text-2xl font-semibold text-slate-900 mb-6">Onboarding Flow</h3>
          <ol className="space-y-4 list-decimal list-inside">
            {steps.map((step, index) => (
              <li key={index} className="text-slate-700 leading-7">
                {step}
              </li>
            ))}
          </ol>
        </Card>
        </div>
      </div>
    </section>
  );
};
