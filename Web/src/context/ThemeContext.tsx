import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type TemaModu = 'koyu' | 'acik' | 'pembe-yesil';

const TEMA_ANAHTARI = 'makupazar-tema';

export interface TemaTanimi {
  mod: TemaModu;
  ad: string;
  colorScheme: 'dark' | 'light';
  swatchPrimary: string;
  swatchSecondary: string;
  vars: Record<string, string>;
}

export const TEMA_PALETLERI: Record<TemaModu, TemaTanimi> = {
  koyu: {
    mod: 'koyu',
    ad: 'Koyu',
    colorScheme: 'dark',
    swatchPrimary: '#5e6ad2',
    swatchSecondary: '#12141a',
    vars: {
      '--bg': '#0b0c10',
      '--bg-image': 'none',
      '--surface': '#12141a',
      '--surface-alt': '#181b23',
      '--surface-elevated': '#1b1f29',
      '--info-strip': '#151822',
      '--input': '#111319',
      '--border': '#232734',
      '--sidebar-bg': 'linear-gradient(180deg, #0e1016 0%, #090a0e 100%)',
      '--sidebar-border': '#1e2230',
      '--sidebar-text': '#e5e7eb',
      '--sidebar-muted': '#8b93a7',
      '--sidebar-hover': 'rgba(255, 255, 255, 0.06)',
      '--sidebar-active-bg': '#5e6ad2',
      '--sidebar-active-fg': '#ffffff',
      '--sidebar-card-bg': 'linear-gradient(135deg, #171a24, #1e2130)',
      '--sidebar-card-border': 'rgba(255, 255, 255, 0.08)',
      '--sidebar-card-text': '#f1f5f9',
      '--sidebar-card-muted': '#94a3b8',
      '--table-header': '#0f1117',
      '--primary': '#5e6ad2',
      '--primary-hover': '#6e7ae2',
      '--primary-soft': 'rgba(94, 106, 210, 0.16)',
      '--primary-fg': '#ffffff',
      '--secondary': '#38bdf8',
      '--text': '#f3f4f6',
      '--muted': '#9ca3af',
      '--success': '#22c55e',
      '--success-bg': 'rgba(34, 197, 94, 0.14)',
      '--danger': '#f87171',
      '--danger-bg': 'rgba(248, 113, 113, 0.14)',
      '--warning': '#fbbf24',
      '--warning-bg': 'rgba(251, 191, 36, 0.14)',
    },
  },
  acik: {
    mod: 'acik',
    ad: 'Açık',
    colorScheme: 'light',
    swatchPrimary: '#4f46e5',
    swatchSecondary: '#ffffff',
    vars: {
      '--bg': '#f6f7f9',
      '--bg-image': 'none',
      '--surface': '#ffffff',
      '--surface-alt': '#f1f3f6',
      '--surface-elevated': '#ffffff',
      '--info-strip': '#eef2ff',
      '--input': '#ffffff',
      '--border': '#e3e6ec',
      '--sidebar-bg': 'linear-gradient(180deg, #ffffff 0%, #fafbfc 100%)',
      '--sidebar-border': '#e3e6ec',
      '--sidebar-text': '#1e293b',
      '--sidebar-muted': '#64748b',
      '--sidebar-hover': '#f1f3f6',
      '--sidebar-active-bg': '#eef2ff',
      '--sidebar-active-fg': '#4f46e5',
      '--sidebar-card-bg': 'linear-gradient(135deg, #eef2ff, #f0f9ff)',
      '--sidebar-card-border': '#dbeafe',
      '--sidebar-card-text': '#0a2540',
      '--sidebar-card-muted': '#475569',
      '--table-header': '#f4f5f8',
      '--primary': '#4f46e5',
      '--primary-hover': '#4338ca',
      '--primary-soft': '#eef2ff',
      '--primary-fg': '#ffffff',
      '--secondary': '#0ea5e9',
      '--text': '#0a2540',
      '--muted': '#5b6778',
      '--success': '#059669',
      '--success-bg': '#ecfdf5',
      '--danger': '#dc2626',
      '--danger-bg': '#fef2f2',
      '--warning': '#d97706',
      '--warning-bg': '#fffbeb',
    },
  },
  'pembe-yesil': {
    mod: 'pembe-yesil',
    ad: 'Pembe & Yeşil',
    colorScheme: 'light',
    swatchPrimary: '#ec4899',
    swatchSecondary: '#10b981',
    vars: {
      '--bg': '#fff1f7',
      '--bg-image': 'linear-gradient(135deg, #ffe4f1 0%, #fff6fa 46%, #e0faee 100%)',
      '--surface': 'rgba(255, 255, 255, 0.92)',
      '--surface-alt': '#e6fbf1',
      '--surface-elevated': '#fffafd',
      '--info-strip': '#d4f7e5',
      '--input': '#fff5fa',
      '--border': '#f7b7d5',
      '--sidebar-bg': 'linear-gradient(180deg, #ffcce4 0%, #ffe6f2 46%, #c8f6df 100%)',
      '--sidebar-border': '#f4a8cc',
      '--sidebar-text': '#9d174d',
      '--sidebar-muted': '#be185d',
      '--sidebar-hover': 'rgba(255, 255, 255, 0.65)',
      '--sidebar-active-bg': 'linear-gradient(135deg, #ec4899, #10b981)',
      '--sidebar-active-fg': '#ffffff',
      '--sidebar-card-bg': 'linear-gradient(135deg, rgba(255, 255, 255, 0.88), rgba(209, 250, 229, 0.92))',
      '--sidebar-card-border': '#a7f3d0',
      '--sidebar-card-text': '#047857',
      '--sidebar-card-muted': '#9d174d',
      '--table-header': '#fce1ee',
      '--primary': '#ec4899',
      '--primary-hover': '#db2777',
      '--primary-soft': '#fce1ee',
      '--primary-fg': '#ffffff',
      '--secondary': '#10b981',
      '--text': '#831843',
      '--muted': '#a63d6e',
      '--success': '#059669',
      '--success-bg': '#d1fae5',
      '--danger': '#e11d48',
      '--danger-bg': '#ffe4e6',
      '--warning': '#0d9488',
      '--warning-bg': '#ccfbf1',
    },
  },
};

export const TEMA_SECENEKLERI: TemaTanimi[] = [
  TEMA_PALETLERI.koyu,
  TEMA_PALETLERI.acik,
  TEMA_PALETLERI['pembe-yesil'],
];

function applyThemeToDocument(tema: TemaModu) {
  const palet = TEMA_PALETLERI[tema] ?? TEMA_PALETLERI.koyu;
  const root = document.documentElement;
  root.setAttribute('data-theme', palet.mod);
  root.style.colorScheme = palet.colorScheme;
  Object.entries(palet.vars).forEach(([k, v]) => {
    root.style.setProperty(k, v);
  });
}

interface ThemeContextValue {
  tema: TemaModu;
  temaAdi: string;
  setTema: (mod: TemaModu) => void;
  cycleTema: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTemaState] = useState<TemaModu>(() => {
    const kayitli = localStorage.getItem(TEMA_ANAHTARI);
    if (kayitli === 'koyu' || kayitli === 'acik' || kayitli === 'pembe-yesil') {
      applyThemeToDocument(kayitli);
      return kayitli;
    }
    applyThemeToDocument('koyu');
    return 'koyu';
  });

  useEffect(() => {
    applyThemeToDocument(tema);
    localStorage.setItem(TEMA_ANAHTARI, tema);
  }, [tema]);

  const setTema = (mod: TemaModu) => {
    applyThemeToDocument(mod);
    setTemaState(mod);
  };

  const cycleTema = () => {
    const index = TEMA_SECENEKLERI.findIndex((t) => t.mod === tema);
    const next = TEMA_SECENEKLERI[(index + 1) % TEMA_SECENEKLERI.length];
    setTema(next.mod);
  };

  return (
    <ThemeContext.Provider
      value={{
        tema,
        temaAdi: TEMA_PALETLERI[tema].ad,
        setTema,
        cycleTema,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
