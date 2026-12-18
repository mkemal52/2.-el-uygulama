import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  authApi,
  type GirisPayload,
  type KayitPayload,
  type KayitResponse,
  type KullaniciMeDto,
} from '../lib/api';

interface AuthContextValue {
  user: KullaniciMeDto | null;
  isLoading: boolean;
  login: (payload: GirisPayload) => Promise<KullaniciMeDto>;
  register: (payload: KayitPayload) => Promise<KayitResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        return await authApi.me();
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const login = async (payload: GirisPayload) => {
    const me = await authApi.login(payload);
    await queryClient.cancelQueries({ queryKey: ['auth', 'me'] });
    queryClient.setQueryData(['auth', 'me'], me);
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
    await queryClient.invalidateQueries({ queryKey: ['favorites'] });
    await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    return me;
  };

  const register = async (payload: KayitPayload) => {
    const res = await authApi.register(payload);
    if (!res.dogrulamaGerekli && res.kullanici) {
      await queryClient.cancelQueries({ queryKey: ['auth', 'me'] });
      queryClient.setQueryData(['auth', 'me'], res.kullanici);
      await queryClient.invalidateQueries({ queryKey: ['listings'] });
    }
    return res;
  };

  const logout = async () => {
    await authApi.logout();
    await queryClient.cancelQueries({ queryKey: ['auth', 'me'] });
    queryClient.setQueryData(['auth', 'me'], null);
    queryClient.removeQueries({
      predicate: (q) => q.queryKey[0] !== 'auth' && q.queryKey[0] !== 'categories',
    });
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
  };

  const refreshUser = async () => {
    await refetch();
  };

  return (
    <AuthContext.Provider
      value={{
        user: data ?? null,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
