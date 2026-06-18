import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { login as loginService, register as registerService, AuthResponse } from '@/services/authService';

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'cashier'
  | 'inventory_officer'
  | 'manufacturing_manager'
  | 'employee'
  | 'hr'
  | 'tax';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (name: string, email: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'vvpos-auth';

const getStoredAuth = (): AuthResponse | null => {
  if (typeof window === 'undefined') return null;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored) as AuthResponse;
  } catch {
    return null;
  }
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => getStoredAuth()?.user ?? null);

  useEffect(() => {
    const auth = getStoredAuth();
    if (auth && !user) {
      setUser(auth.user);
    }
  }, [user]);

  const persistAuth = (auth: AuthResponse | null) => {
    if (typeof window === 'undefined') return;
    if (auth) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  };

  const login = async (email: string, password: string) => {
    const auth = await loginService(email, password);
    setUser(auth.user);
    persistAuth(auth);
  };

  const logout = () => {
    setUser(null);
    persistAuth(null);
    // Clear JWT token used by apiClient
    localStorage.removeItem('token');
  };

  const register = async (name: string, email: string, password: string) => {
    const auth = await registerService(name, email, password);
    setUser(auth.user);
    persistAuth(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        logout,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
