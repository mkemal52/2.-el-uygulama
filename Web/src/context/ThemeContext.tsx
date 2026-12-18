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
    swatchPrimary: '#6d5df6',
    swatchSecondary: '#22d3ee',
    vars: {
      '--bg': '#0d111d',
      '--surface': '#161c2e',
      '--surface-alt': '#121828',
      '--info-strip': '#1a223a',
      '--input': '#101524',
      '--border': '#2a3452',
      '--sidebar-bg': '#0a0e18',
      '--sidebar-card': '#1c243e',
      '--sidebar-top': '#201b48',
      '--sidebar-bottom': '#0b0f1a',
      '--table-header': '#0c101b',
      '--primary': '#6d5df6',
      '--primary-hover': '#5a49e3',
      '--primary-soft': '#24214a',
      '--primary-fg': '#ffffff',
      '--secondary': '#22d3ee',
      '--text': '#f1f5f9',
      '--muted': '#94a3b8',
      '--success': '#10b981',
      '--success-bg': '#10302a',
      '--danger': '#ef4444',
      '--danger-bg': '#3a161c',
      '--warning': '#f59e0b',
      '--warning-bg': '#342610',
    },
  },
  acik: {
    mod: 'acik',
    ad: 'Açık',
    colorScheme: 'light',
    swatchPrimary: '#4f46e5',
    swatchSecondary: '#f1f5fb',
    vars: {
      '--bg': '#f1f5fb',
      '--surface': '#fefeff',
      '--surface-alt': '#f4f7fc',
      '--info-strip': '#e4ecfa',
      '--input': '#f6f9fd',
      '--border': '#cbd5e1',
      '--sidebar-bg': '#1e293b',
      '--sidebar-card': '#334155',
      '--sidebar-top': '#312e81',
      '--sidebar-bottom': '#1e293b',
      '--table-header': '#e2e8f4',
      '--primary': '#4f46e5',
      '--primary-hover': '#4338ca',
      '--primary-soft': '#dce4fe',
      '--primary-fg': '#ffffff',
      '--secondary': '#0ea5e9',
      '--text': '#0f172a',
      '--muted': '#475569',
      '--success': '#059669',
      '--success-bg': '#d1fae5',
      '--danger': '#dc2626',
      '--danger-bg': '#fee2e2',
      '--warning': '#d97706',
      '--warning-bg': '#fef3c7',
    },
  },
  'pembe-yesil': {
    mod: 'pembe-yesil',
    ad: 'Pembe & Yeşil',
    colorScheme: 'light',
    swatchPrimary: '#ec4899',
    swatchSecondary: '#10b981',
    vars: {
      '--bg': '#fff0f6',
      '--surface': '#fffafc',
      '--surface-alt': '#eafbf3',
      '--info-strip': '#d8f8ea',
      '--input': '#fdf2f8',
      '--border': '#f4b2d0',
      '--sidebar-bg': '#441634',
      '--sidebar-card': '#11845e',
      '--sidebar-top': '#701a4e',
      '--sidebar-bottom': '#164e3a',
      '--table-header': '#fbe0ee',
      '--primary': '#ec4899',
      '--primary-hover': '#db2777',
      '--primary-soft': '#fcd8eb',
      '--primary-fg': '#ffffff',
      '--secondary': '#10b981',
      '--text': '#401230',
      '--muted': '#803e64',
      '--success': '#0e9f6e',
      '--success-bg': '#cef7e4',
      '--danger': '#e11d48',
      '--danger-bg': '#ffe4ea',
      '--warning': '#da7c10',
      '--warning-bg': '#fef4ce',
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
