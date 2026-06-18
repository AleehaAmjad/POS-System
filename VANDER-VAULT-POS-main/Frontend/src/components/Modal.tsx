import * as React from 'react';

export interface ModalProps {
    isOpen: boolean;
    onClose?: () => void;
    title?: string;
    children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
            <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    {title ? <h2 className="text-lg font-semibold text-slate-900">{title}</h2> : null}
                    {onClose ? (
                        <button
                            type="button"
                            className="rounded-md px-2 py-1 text-slate-500 transition hover:bg-slate-100"
                            onClick={onClose}
                        >
                            Close
                        </button>
                    ) : null}
                </div>
                <div className="p-6 overflow-y-auto">{children}</div>
            </div>
        </div>
    );
}
