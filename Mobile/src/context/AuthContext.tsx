import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  authApi,
  clearTokens,
  loadTokens,
  saveTokens,
  type KullaniciMeDto,
} from '../lib/api';
import { getApiBaseUrl } from '../lib/config';

interface AuthContextValue {
  user: KullaniciMeDto | null;
  isLoading: boolean;
  login: (kimlik: string, sifre: string) => Promise<KullaniciMeDto>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<KullaniciMeDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await getApiBaseUrl();
        const { accessToken, refreshToken } = await loadTokens();
        if (!accessToken && !refreshToken) {
          if (active) setUser(null);
          return;
        }
        const me = await authApi.me();
        if (active) setUser(me);
      } catch {
        await clearTokens();
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = async (kimlik: string, sifre: string) => {
    const res = await authApi.mobileLogin(kimlik.trim(), sifre);
    await saveTokens(res.accessToken, res.refreshToken);
    setUser(res.kullanici);
    queryClient.invalidateQueries({ queryKey: ['listings'] });
    queryClient.invalidateQueries({ queryKey: ['favorites'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    return res.kullanici;
  };

  const logout = async () => {
    await authApi.mobileLogout();
    await clearTokens();
    setUser(null);
    queryClient.clear();
  };

  const refreshUser = async () => {
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {}
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
