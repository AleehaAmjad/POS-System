import React from 'react';

interface LayoutProps {
    children: React.ReactNode;
    userRole?: 'admin' | 'hr' | 'employee' | 'accountant';
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
    return (
        <div className="min-h-full">
            <div className="container mx-auto px-6 py-8">
                {children}
            </div>
        </div>
    );
};
