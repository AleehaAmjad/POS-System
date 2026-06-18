import React from 'react';
import { ArrowLeft, ShoppingCart } from 'lucide-react';

interface AuthBackToHomeProps {
  onBackToHome: () => void;
}

export const AuthBackToHome: React.FC<AuthBackToHomeProps> = ({ onBackToHome }) => {
  return (
    <button
      type="button"
      onClick={onBackToHome}
      className="absolute top-4 left-4 z-10 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-white/60 hover:text-slate-900 sm:top-6 sm:left-6"
      aria-label="Back to Home"
    >
      <ArrowLeft className="h-4 w-4 shrink-0" />
      <span className="hidden sm:inline-flex sm:items-center sm:gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 to-teal-500">
          <ShoppingCart className="h-4 w-4 text-white" />
        </span>
        <span>Back to Home</span>
      </span>
      <span className="sm:hidden">Back to Home</span>
    </button>
  );
};
