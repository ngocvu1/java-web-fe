'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authApi, getStoredToken, setStoredToken } from '@/lib/api';
import type { LoginResponseData, UserDto } from '@/types/api';

type AuthModalKind = 'login' | 'register' | 'profile' | null;

interface AuthContextValue {
  user: UserDto | null;
  loading: boolean;
  activeModal: AuthModalKind;
  openLogin: (onSuccess?: (res: LoginResponseData) => void) => void;
  openRegister: () => void;
  openProfile: () => void;
  closeModal: () => void;
  loginSuccess: (data: LoginResponseData) => void;
  refreshUser: () => Promise<UserDto | null>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeModal, setActiveModal] = useState<AuthModalKind>(null);
  const onLoginSuccessRef = useRef<((res: LoginResponseData) => void) | undefined>(undefined);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await authApi.me();
      setUser(res.data);
      return res.data;
    } catch {
      setStoredToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('n11:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('n11:unauthorized', handleUnauthorized);
  }, []);

  const openLogin = useCallback((onSuccess?: (res: LoginResponseData) => void) => {
    onLoginSuccessRef.current = onSuccess;
    setActiveModal('login');
  }, []);

  const openRegister = useCallback(() => {
    setActiveModal('register');
  }, []);

  const openProfile = useCallback(() => {
    setActiveModal('profile');
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const loginSuccess = useCallback((data: LoginResponseData) => {
    setStoredToken(data.accessToken);
    setUser(data.user);
    setActiveModal(null);
    const cb = onLoginSuccessRef.current;
    onLoginSuccessRef.current = undefined;
    if (cb) {
      cb(data);
    }
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        activeModal,
        openLogin,
        openRegister,
        openProfile,
        closeModal,
        loginSuccess,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
