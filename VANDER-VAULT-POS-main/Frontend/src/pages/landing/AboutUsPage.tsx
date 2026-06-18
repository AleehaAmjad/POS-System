import React from 'react';
import { SecondaryNavBar } from '@/pages/landing/SecondaryNavBar';
import { AboutSection } from '@/pages/landing/AboutSection';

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
  return (
    <div className="min-h-screen bg-white">
      <SecondaryNavBar
        active="about"
        onOpenLanding={onOpenLanding}
        onOpenAbout={onOpenAbout}
        onOpenUserManual={onOpenUserManual}
        onOpenContact={onOpenContact}
      />
      <div className="pt-20">
        <AboutSection />
      </div>
    </div>
  );
};
