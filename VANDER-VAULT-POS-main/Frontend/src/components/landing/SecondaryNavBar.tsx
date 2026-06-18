import React from 'react';
import { ShoppingCart } from 'lucide-react';

type ActiveKey = 'home' | 'about' | 'user-manual' | 'contact';

interface SecondaryNavBarProps {
  active: ActiveKey;
  onOpenLanding: () => void;
  onOpenAbout: () => void;
  onOpenUserManual: () => void;
  onOpenContact: () => void;
}

export const SecondaryNavBar: React.FC<SecondaryNavBarProps> = ({
  active,
  onOpenLanding,
  onOpenAbout,
  onOpenUserManual,
  onOpenContact,
}) => {
  const linkBase =
    'px-3 py-2 rounded-md text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-400';
  const linkIdle = 'text-slate-200/90 hover:text-white hover:bg-white/10';
  const linkActive = 'text-white bg-white/15 ring-1 ring-white/15';

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="bg-slate-950/85 backdrop-blur border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3">
            <button
              type="button"
              className="flex items-center gap-2 text-left"
              onClick={onOpenLanding}
            >
              <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-teal-500 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-white" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold text-white">Vv POS</div>
                <div className="text-xs text-slate-300">Help & Information</div>
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-2">
              <button
                type="button"
                className={`${linkBase} ${active === 'home' ? linkActive : linkIdle}`}
                onClick={onOpenLanding}
              >
                Home
              </button>
              <button
                type="button"
                className={`${linkBase} ${active === 'about' ? linkActive : linkIdle}`}
                onClick={onOpenAbout}
              >
                About
              </button>
              <button
                type="button"
                className={`${linkBase} ${active === 'user-manual' ? linkActive : linkIdle}`}
                onClick={onOpenUserManual}
              >
                User Manual
              </button>
              <button
                type="button"
                className={`${linkBase} ${active === 'contact' ? linkActive : linkIdle}`}
                onClick={onOpenContact}
              >
                Contact
              </button>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
};

