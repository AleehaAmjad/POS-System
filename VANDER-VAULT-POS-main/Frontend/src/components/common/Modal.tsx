import * as React from 'react';
import { createPortal } from 'react-dom';

export interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  title?: string;
  children: React.ReactNode;
  /** Dialog width preset */
  size?: 'md' | 'lg' | 'xl';
  /** Pin action buttons below scrollable body */
  footer?: React.ReactNode;
}

const sizeClass: Record<NonNullable<ModalProps['size']>, string> = {
  md: 'max-w-lg',
  lg: 'max-w-3xl',
  xl: 'max-w-4xl',
};

export function Modal({ isOpen, onClose, title, children, size = 'lg', footer }: ModalProps) {
  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-[1px]"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        className={`relative z-10 flex w-full flex-col ${sizeClass[size]} max-h-[min(92vh,920px)] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          {title ? (
            <h2 id="modal-title" className="text-lg font-semibold text-slate-900 pr-4">
              {title}
            </h2>
          ) : (
            <span />
          )}
          {onClose ? (
            <button
              type="button"
              className="shrink-0 rounded-lg px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-100"
              onClick={onClose}
            >
              Close
            </button>
          ) : null}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 py-4 sm:px-6">{children}</div>
        {footer ? (
          <div className="shrink-0 border-t border-slate-200 bg-slate-50/80 px-5 py-4 sm:px-6">{footer}</div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
