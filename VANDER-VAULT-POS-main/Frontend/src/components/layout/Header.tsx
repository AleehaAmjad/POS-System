import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Bell, Settings, LogOut, User, HelpCircle } from 'lucide-react';

interface HeaderProps {
  title: string;
  breadcrumbs?: string[];
}

export const Header: React.FC<HeaderProps> = ({ title, breadcrumbs = [] }) => {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-40">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {breadcrumbs.length > 0 && (
          <div className="flex items-center gap-2 mt-1">
            {breadcrumbs.map((crumb, index) => (
              <React.Fragment key={index}>
                <span className="text-sm text-slate-500">{crumb}</span>
                {index < breadcrumbs.length - 1 && (
                  <span className="text-slate-300">/</span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              <Badge className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 bg-red-500 text-white text-xs">
                3
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="max-h-96 overflow-y-auto">
              <div className="p-3 hover:bg-slate-50 cursor-pointer border-b">
                <div className="text-sm font-medium text-slate-900">Low Stock Alert</div>
                <div className="text-xs text-slate-500 mt-1">Product B is running low on stock</div>
                <div className="text-xs text-slate-400 mt-1">2 hours ago</div>
              </div>
              <div className="p-3 hover:bg-slate-50 cursor-pointer border-b">
                <div className="text-sm font-medium text-slate-900">New Order Received</div>
                <div className="text-xs text-slate-500 mt-1">Order #TXN-003 needs approval</div>
                <div className="text-xs text-slate-400 mt-1">5 hours ago</div>
              </div>
              <div className="p-3 hover:bg-slate-50 cursor-pointer">
                <div className="text-sm font-medium text-slate-900">System Update</div>
                <div className="text-xs text-slate-500 mt-1">New features available</div>
                <div className="text-xs text-slate-400 mt-1">1 day ago</div>
              </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Help */}
        <Button variant="ghost" size="icon">
          <HelpCircle className="w-5 h-5" />
        </Button>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-3 hover:bg-slate-50 rounded-lg px-3 py-2 transition-colors">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-teal-500 rounded-full flex items-center justify-center">
                <span className="text-sm font-semibold text-white">
                  {user?.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="text-left hidden md:block">
                <div className="text-sm font-medium text-slate-900">{user?.name}</div>
                <div className="text-xs text-slate-500 capitalize">
                  {user?.role.replace('_', ' ')}
                </div>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <User className="w-4 h-4 mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-red-600">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
