import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  authApi,
  type GirisPayload,
  type KayitPayload,
  type KullaniciMeDto,
} from '../lib/api';

interface AuthContextValue {
  user: KullaniciMeDto | null;
  isLoading: boolean;
  login: (payload: GirisPayload) => Promise<KullaniciMeDto>;
  register: (payload: KayitPayload) => Promise<KullaniciMeDto>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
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
    queryClient.setQueryData(['auth', 'me'], me);
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
    await queryClient.invalidateQueries({ queryKey: ['favorites'] });
    return me;
  };

  const register = async (payload: KayitPayload) => {
    const me = await authApi.register(payload);
    queryClient.setQueryData(['auth', 'me'], me);
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
    return me;
  };

  const logout = async () => {
    await authApi.logout();
    queryClient.setQueryData(['auth', 'me'], null);
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
    await queryClient.invalidateQueries({ queryKey: ['favorites'] });
  };

  const refreshUser = async () => {
    await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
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
