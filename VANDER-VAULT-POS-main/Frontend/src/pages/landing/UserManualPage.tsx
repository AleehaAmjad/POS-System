import React from 'react';
import { SecondaryNavBar } from '@/pages/landing/SecondaryNavBar';
import { UserManualSection } from '@/pages/landing/UserManualSection';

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
  return (
    <div className="min-h-screen bg-slate-50">
      <SecondaryNavBar
        active="user-manual"
        onOpenLanding={onOpenLanding}
        onOpenAbout={onOpenAbout}
        onOpenUserManual={onOpenUserManual}
        onOpenContact={onOpenContact}
      />
      <div className="pt-20">
        <UserManualSection />
      </div>
    </div>
  );
};
