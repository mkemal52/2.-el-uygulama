import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';

export type TemaModu = 'koyu' | 'acik' | 'pembe-yesil';

export interface ThemeColors {
  mode: TemaModu;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  primary: string;
  primaryFg: string;
  secondary: string;
  brandEmerald: string;
  brandPink: string;
  brandGold: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  headerBg: string;
  headerText: string;
  tabBarBg: string;
  tabBarBorder: string;
}

export const BRAND_EMERALD = '#19976E';
export const BRAND_PINK = '#FF85C0';
export const BRAND_GOLD = '#F2A42A';

const THEMES: Record<TemaModu, ThemeColors> = {
  koyu: {
    mode: 'koyu',
    isDark: true,
    bg: '#0b0c10',
    surface: '#131620',
    surfaceAlt: '#1b1f2e',
    border: '#252a3d',
    text: '#f3f4f6',
    muted: '#94a0b8',
    primary: '#7c3aed',
    primaryFg: '#ffffff',
    secondary: '#ec4899',
    brandEmerald: BRAND_EMERALD,
    brandPink: BRAND_PINK,
    brandGold: BRAND_GOLD,
    success: '#22c55e',
    successBg: 'rgba(34,197,94,0.14)',
    warning: '#f59e0b',
    warningBg: 'rgba(245,158,11,0.14)',
    danger: '#ef4444',
    dangerBg: 'rgba(239,68,68,0.15)',
    headerBg: '#0e1016',
    headerText: '#f3f4f6',
    tabBarBg: '#0e1016',
    tabBarBorder: '#1e2230',
  },
  acik: {
    mode: 'acik',
    isDark: false,
    bg: '#f6f7fb',
    surface: '#ffffff',
    surfaceAlt: '#f1f3f9',
    border: '#e5e7f0',
    text: '#1f2937',
    muted: '#6b7280',
    primary: '#7c3aed',
    primaryFg: '#ffffff',
    secondary: '#6366f1',
    brandEmerald: BRAND_EMERALD,
    brandPink: BRAND_PINK,
    brandGold: BRAND_GOLD,
    success: '#16a34a',
    successBg: 'rgba(22,163,74,0.10)',
    warning: '#d97706',
    warningBg: 'rgba(217,119,6,0.10)',
    danger: '#dc2626',
    dangerBg: 'rgba(220,38,38,0.10)',
    headerBg: '#19976E',
    headerText: '#ffffff',
    tabBarBg: '#ffffff',
    tabBarBorder: '#e8eaf2',
  },
  'pembe-yesil': {
    mode: 'pembe-yesil',
    isDark: false,
    bg: '#fff3f8',
    surface: '#ffffff',
    surfaceAlt: '#e9f9f0',
    border: '#f4c7de',
    text: '#1f2937',
    muted: '#5f6f67',
    primary: '#ec2f92',
    primaryFg: '#ffffff',
    secondary: '#22c55e',
    brandEmerald: BRAND_EMERALD,
    brandPink: BRAND_PINK,
    brandGold: BRAND_GOLD,
    success: '#16a34a',
    successBg: 'rgba(34,197,94,0.14)',
    warning: '#d97706',
    warningBg: 'rgba(245,158,11,0.14)',
    danger: '#e11d48',
    dangerBg: 'rgba(225,29,72,0.12)',
    headerBg: '#19976E',
    headerText: '#ffffff',
    tabBarBg: '#fff8fb',
    tabBarBorder: '#f4c7de',
  },
};

export const TEMA_SECENEKLERI: { mod: TemaModu; ad: string }[] = [
  { mod: 'koyu', ad: 'Koyu' },
  { mod: 'acik', ad: 'Açık' },
  { mod: 'pembe-yesil', ad: 'Pembe & Yeşil' },
];

const THEME_KEY = 'ogrencidenn_tema';

interface ThemeContextValue {
  tema: TemaModu;
  colors: ThemeColors;
  setTema: (mod: TemaModu) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTemaState] = useState<TemaModu>('koyu');

  useEffect(() => {
    SecureStore.getItemAsync(THEME_KEY)
      .then((saved) => {
        if (saved === 'koyu' || saved === 'acik' || saved === 'pembe-yesil') {
          setTemaState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setTema = async (mod: TemaModu) => {
    setTemaState(mod);
    try {
      await SecureStore.setItemAsync(THEME_KEY, mod);
    } catch {}
  };

  return (
    <ThemeContext.Provider value={{ tema, colors: THEMES[tema], setTema }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
