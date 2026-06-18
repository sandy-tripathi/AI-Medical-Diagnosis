import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../api/axios';

type User = {
  id: string;
  email: string;
  full_name: string;
  role: 'patient' | 'doctor';
  age?: number;
  gender?: string;
  medical_history?: string;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
};

type RegisterData = {
  email: string;
  password: string;
  full_name: string;
  role: 'patient' | 'doctor';
  age?: number;
  gender?: string;
  medical_history?: string;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Restore session from localStorage
    const savedToken = localStorage.getItem('medai_token');
    const savedUser = localStorage.getItem('medai_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/api/auth/login', { email, password });
    const { token: newToken, user: newUser } = res.data;
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('medai_token', newToken);
    localStorage.setItem('medai_user', JSON.stringify(newUser));
  };

  const register = async (data: RegisterData) => {
    const res = await api.post('/api/auth/register', data);
    const { token: newToken, user: newUser } = res.data;
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('medai_token', newToken);
    localStorage.setItem('medai_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('medai_token');
    localStorage.removeItem('medai_user');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
