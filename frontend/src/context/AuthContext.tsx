import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getStoredToken, setStoredToken, setUnauthorizedHandler } from '../services/apiClient';
import { authService } from '../services/authService';
import { LoginPayload, PublicUser, StaffLoginPayload } from '../types/auth';

interface AuthContextValue {
  user: PublicUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (payload: LoginPayload) => Promise<PublicUser>;
  loginStaff: (payload: StaffLoginPayload) => Promise<PublicUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsInitializing(false);
      return;
    }

    try {
      const { user: currentUser } = await authService.getCurrentUser();
      setUser(currentUser);
    } catch {
      clearSession();
    } finally {
      setIsInitializing(false);
    }
  }, [clearSession]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload): Promise<PublicUser> => {
    const result = await authService.login(payload);
    setStoredToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const loginStaff = useCallback(async (payload: StaffLoginPayload): Promise<PublicUser> => {
    const result = await authService.loginStaff(payload);
    setStoredToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await authService.logout();
      }
    } catch {
      // Clear local session regardless of backend network error
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isInitializing,
        login,
        loginStaff,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext must be used inside AuthProvider');
  }
  return ctx;
}
