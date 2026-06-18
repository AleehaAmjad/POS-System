import React from 'react';
import { SecondaryNavBar } from '@/pages/landing/SecondaryNavBar';
import { ContactSection } from '@/pages/landing/ContactSection';

interface ContactUsPageProps {
  onOpenLanding: () => void;
  onOpenAbout: () => void;
  onOpenUserManual: () => void;
  onOpenContact: () => void;
}

export const ContactUsPage: React.FC<ContactUsPageProps> = ({
  onOpenLanding,
  onOpenAbout,
  onOpenUserManual,
  onOpenContact,
}) => {
  return (
    <div className="min-h-screen bg-white">
      <SecondaryNavBar
        active="contact"
        onOpenLanding={onOpenLanding}
        onOpenAbout={onOpenAbout}
        onOpenUserManual={onOpenUserManual}
        onOpenContact={onOpenContact}
      />
      <div className="pt-20">
        <ContactSection />
      </div>
    </div>
  );
};
