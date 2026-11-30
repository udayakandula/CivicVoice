import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/domainServices.js';

const AuthContext = createContext(null);

export const ADMIN_ROLES = ['staff', 'dept_admin', 'super_admin'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pendingVoiceDraft, setPendingVoiceDraft] = useState(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.sessionStorage.getItem('cv_voice_draft') : null;
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const savePendingVoiceDraft = useCallback((draft) => {
    setPendingVoiceDraft(draft);
    if (typeof window !== 'undefined') {
      if (draft) {
        window.sessionStorage.setItem('cv_voice_draft', JSON.stringify(draft));
      } else {
        window.sessionStorage.removeItem('cv_voice_draft');
      }
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authService.me();
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: Boolean(user && ADMIN_ROLES.includes(user.role)),
      login,
      register,
      logout,
      refreshUser,
      pendingVoiceDraft,
      savePendingVoiceDraft,
    }),
    [user, loading, login, register, logout, refreshUser, pendingVoiceDraft, savePendingVoiceDraft]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
