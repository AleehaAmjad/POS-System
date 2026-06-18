import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

export const UserManualSection: React.FC = () => {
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
    <section id="user-manual" className="scroll-mt-24 bg-slate-50 py-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 text-center">
          <Badge className="mb-4 border-teal-200 bg-teal-50 text-teal-700">User Manual</Badge>
          <h2 className="mb-4 text-4xl font-bold text-slate-900">Getting Started Process</h2>
          <p className="mx-auto max-w-3xl text-lg text-slate-600">
            This section documents how a user enters the system from the landing page through admin
            approval and contact submission. It is a process reference only.
          </p>
        </div>

        <Card className="border-slate-200 p-8">
          <h3 className="mb-6 text-2xl font-semibold text-slate-900">Onboarding Flow</h3>
          <ol className="list-inside list-decimal space-y-4">
            {steps.map((step, index) => (
              <li key={index} className="leading-7 text-slate-700">
                {step}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </section>
  );
};
