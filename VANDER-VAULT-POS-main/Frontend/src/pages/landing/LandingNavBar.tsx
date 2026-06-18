import React, { useState } from 'react';
import { ShoppingCart, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/utils';

export interface LandingNavBarProps {
  onLogin: () => void;
  onRegister: () => void;
}

/** One shared style for Features → User Manual (anchors + route actions). */
const navItemClass =
  'inline-flex w-full items-center justify-center rounded-md px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 lg:inline-flex lg:w-auto lg:py-2';

export const LandingNavBar: React.FC<LandingNavBarProps> = ({ onLogin, onRegister }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  const handleLogin = () => {
    onLogin();
    closeMobile();
  };

  const handleRegister = () => {
    onRegister();
    closeMobile();
  };

  const NavItems = ({ stacked }: { stacked?: boolean }) => (
    <>
      <a href="#features" className={navItemClass} onClick={closeMobile}>
        Features
      </a>
      <a href="#pricing" className={navItemClass} onClick={closeMobile}>
        Pricing
      </a>
      <a href="#about" className={navItemClass} onClick={closeMobile}>
        About
      </a>
      <a href="#contact" className={navItemClass} onClick={closeMobile}>
        Contact
      </a>
      <a href="#user-manual" className={navItemClass} onClick={closeMobile}>
        User Manual 
      </a> 
    
      {stacked && (
        <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3 lg:hidden">
          <Button variant="outline" className="w-full border-slate-200 text-slate-800" onClick={handleLogin}>
            Login
          </Button>
          <Button
            className="w-full bg-gradient-to-r from-blue-600 to-teal-600 text-white shadow-sm hover:from-blue-600/90 hover:to-teal-600/90"
            onClick={handleRegister}
          >
            Get Started
          </Button>
        </div>
      )}
    </>
  );

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <a
            href="#top"
            className="flex min-w-0 shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            onClick={closeMobile}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-teal-500">
              <ShoppingCart className="h-6 w-6 text-white" aria-hidden />
            </div>
            <span className="truncate text-lg font-semibold tracking-tight text-slate-900">Vv POS</span>
          </a>

          {/* Desktop: one row — Features … User Manual | Login | Get Started */}
          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex" aria-label="Primary">
            <div className="flex flex-wrap items-center justify-center gap-0.5">
              <NavItems />
            </div>
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <Button variant="ghost" size="default" className="text-slate-700" onClick={onLogin}>
              Login
            </Button>
            <Button
              size="default"
              className="bg-gradient-to-r from-blue-600 to-teal-600 text-white shadow-sm hover:from-blue-600/90 hover:to-teal-600/90"
              onClick={onRegister}
            >
              Get Started
            </Button>
          </div>

          {/* Mobile: single bar — logo + menu only; all seven items live in the panel */}
          <div className="flex shrink-0 items-center lg:hidden">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="border-slate-200"
              aria-expanded={mobileOpen}
              aria-controls="landing-mobile-nav"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileOpen((o) => !o)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="landing-mobile-nav"
            className="border-t border-slate-200 py-3 lg:hidden"
            role="dialog"
            aria-label="Navigation menu"
          >
            <div className="flex flex-col gap-0.5">
              <NavItems stacked />
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
