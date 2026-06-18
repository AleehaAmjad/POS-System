import React from 'react';

interface PagePlaceholderProps {
    title: string;
    description: string;
    actionLabel?: string;
}

export const PagePlaceholder: React.FC<PagePlaceholderProps> = ({ title, description, actionLabel }) => {
    return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
            <div className="max-w-3xl w-full rounded-3xl border border-slate-200 bg-white/95 p-10 shadow-sm">
                <div className="mb-6 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                        <span className="text-3xl">📄</span>
                    </div>
                    <h1 className="text-3xl font-semibold text-slate-900">{title}</h1>
                    <p className="mt-3 text-slate-600">{description}</p>
                </div>
                {actionLabel && (
                    <div className="text-center">
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                            {actionLabel}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
};
