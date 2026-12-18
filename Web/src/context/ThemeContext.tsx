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
      '--header-bg': 'rgba(18, 20, 26, 0.88)',
      '--header-border': '#232734',
      '--header-text': '#f3f4f6',
      '--header-muted': '#9ca3af',
      '--input': '#111319',
      '--border': '#232734',
      '--sidebar-bg': 'linear-gradient(180deg, #0e1016 0%, #090a0e 100%)',
      '--sidebar-border': '#1e2230',
      '--sidebar-text': '#e5e7eb',
      '--sidebar-muted': '#8b93a7',
      '--sidebar-hover': 'rgba(255, 255, 255, 0.06)',
      '--sidebar-active-bg': '#5e6ad2',
      '--sidebar-active-fg': '#ffffff',
      '--sidebar-active-border': 'rgba(255, 255, 255, 0.12)',
      '--sidebar-card-bg': 'linear-gradient(135deg, #171a24, #1e2130)',
      '--sidebar-card-border': 'rgba(255, 255, 255, 0.08)',
      '--sidebar-card-text': '#f1f5f9',
      '--sidebar-card-muted': '#94a3b8',
      '--sidebar-logout-bg': 'rgba(255, 255, 255, 0.06)',
      '--sidebar-logout-text': '#e5e7eb',
      '--sidebar-logout-border': 'transparent',
      '--hero-bg': 'radial-gradient(circle at 80% 20%, rgba(94, 106, 210, 0.25), transparent 45%), linear-gradient(115deg, #141722 0%, #171a29 55%, #1c182c 100%)',
      '--hero-border': '#262b3d',
      '--hero-text': '#f9fafb',
      '--hero-muted': '#9ca3af',
      '--hero-badge-bg': 'rgba(94, 106, 210, 0.16)',
      '--hero-badge-text': '#a5b4fc',
      '--hero-badge-border': 'rgba(94, 106, 210, 0.35)',
      '--table-header': '#0f1117',
      '--primary': '#5e6ad2',
      '--primary-hover': '#6e7ae2',
      '--primary-soft': 'rgba(94, 106, 210, 0.16)',
      '--primary-fg': '#ffffff',
      '--primary-gradient': 'linear-gradient(135deg, #5e6ad2 0%, #7c3aed 100%)',
      '--primary-shadow': '0 4px 14px rgba(94, 106, 210, 0.35)',
      '--theme-active-bg': 'linear-gradient(135deg, #5e6ad2 0%, #7c3aed 100%)',
      '--theme-active-fg': '#ffffff',
      '--pill-bg': '#181b23',
      '--pill-border': '#262b3b',
      '--pill-text': '#e5e7eb',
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
    swatchPrimary: '#7c3aed',
    swatchSecondary: '#ffffff',
    vars: {
      '--bg': '#f6f7fb',
      '--bg-image': 'radial-gradient(circle at 88% 8%, rgba(244, 198, 232, 0.28), transparent 36%), radial-gradient(circle at 18% 12%, rgba(199, 210, 254, 0.28), transparent 38%)',
      '--surface': 'rgba(255, 255, 255, 0.96)',
      '--surface-alt': '#f1f3f9',
      '--surface-elevated': '#ffffff',
      '--info-strip': '#ede9fe',
      '--header-bg': 'rgba(255, 255, 255, 0.88)',
      '--header-border': '#e7e9f2',
      '--header-text': '#111827',
      '--header-muted': '#6b7280',
      '--input': '#ffffff',
      '--border': '#e5e7f0',
      '--sidebar-bg': '#ffffff',
      '--sidebar-border': '#e8eaf2',
      '--sidebar-text': '#1f2937',
      '--sidebar-muted': '#6b7280',
      '--sidebar-hover': '#f3f4fa',
      '--sidebar-active-bg': 'linear-gradient(90deg, #ede9fe 0%, #f3e8ff 100%)',
      '--sidebar-active-fg': '#6d28d9',
      '--sidebar-active-border': 'rgba(124, 58, 237, 0.16)',
      '--sidebar-card-bg': '#f3f5fb',
      '--sidebar-card-border': '#e5e8f2',
      '--sidebar-card-text': '#111827',
      '--sidebar-card-muted': '#4b5563',
      '--sidebar-logout-bg': '#f3f5fb',
      '--sidebar-logout-text': '#1f2937',
      '--sidebar-logout-border': '#e5e8f2',
      '--hero-bg': 'radial-gradient(circle at 72% 88%, rgba(255, 255, 255, 0.45) 0%, transparent 42%), radial-gradient(circle at 48% 14%, rgba(196, 181, 253, 0.45) 0%, transparent 45%), linear-gradient(110deg, #dfe6ff 0%, #ece7ff 32%, #d8e7ff 58%, #fce1f2 84%, #fbc8e6 100%)',
      '--hero-border': 'rgba(167, 139, 250, 0.28)',
      '--hero-text': '#0f172a',
      '--hero-muted': '#334155',
      '--hero-badge-bg': 'rgba(255, 255, 255, 0.88)',
      '--hero-badge-text': '#1f2937',
      '--hero-badge-border': 'rgba(255, 255, 255, 0.95)',
      '--table-header': '#f3f5fa',
      '--primary': '#7c3aed',
      '--primary-hover': '#6d28d9',
      '--primary-soft': '#ede9fe',
      '--primary-fg': '#ffffff',
      '--primary-gradient': 'linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)',
      '--primary-shadow': '0 4px 14px rgba(124, 58, 237, 0.30)',
      '--theme-active-bg': 'linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)',
      '--theme-active-fg': '#ffffff',
      '--pill-bg': 'rgba(255, 255, 255, 0.92)',
      '--pill-border': '#e5e7f0',
      '--pill-text': '#1f2937',
      '--secondary': '#6366f1',
      '--text': '#111827',
      '--muted': '#6b7280',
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
    swatchPrimary: '#22c55e',
    swatchSecondary: '#ec4899',
    vars: {
      '--bg': '#f9f6f8',
      '--bg-image': 'linear-gradient(108deg, #b8f1ce 0%, #e4f8ec 26%, #f9f5f8 54%, #ffd6e9 82%, #ffb0d5 100%)',
      '--surface': 'rgba(255, 255, 255, 0.88)',
      '--surface-alt': 'rgba(240, 253, 244, 0.9)',
      '--surface-elevated': '#ffffff',
      '--info-strip': '#d4f7e5',
      '--header-bg': 'linear-gradient(90deg, rgba(118, 224, 158, 0.88) 0%, rgba(190, 240, 207, 0.82) 32%, rgba(250, 242, 247, 0.78) 62%, rgba(255, 190, 221, 0.88) 86%, rgba(255, 158, 204, 0.92) 100%)',
      '--header-border': 'rgba(255, 255, 255, 0.55)',
      '--header-text': '#0f172a',
      '--header-muted': '#1f2937',
      '--input': 'rgba(255, 255, 255, 0.88)',
      '--border': 'rgba(226, 232, 240, 0.9)',
      '--sidebar-bg': 'linear-gradient(170deg, #3fd07d 0%, #6fe09c 26%, #b2e6c2 48%, #f1b3ce 68%, #f768b0 88%, #ec2f92 100%)',
      '--sidebar-border': 'rgba(255, 255, 255, 0.45)',
      '--sidebar-text': '#ffffff',
      '--sidebar-muted': 'rgba(255, 255, 255, 0.88)',
      '--sidebar-hover': 'rgba(255, 255, 255, 0.22)',
      '--sidebar-active-bg': 'linear-gradient(90deg, #ffffff 0%, #ffeef6 100%)',
      '--sidebar-active-fg': '#065f46',
      '--sidebar-active-border': 'rgba(255, 255, 255, 0.9)',
      '--sidebar-card-bg': 'rgba(255, 255, 255, 0.22)',
      '--sidebar-card-border': 'rgba(255, 255, 255, 0.42)',
      '--sidebar-card-text': '#ffffff',
      '--sidebar-card-muted': 'rgba(255, 255, 255, 0.92)',
      '--sidebar-logout-bg': 'rgba(255, 255, 255, 0.28)',
      '--sidebar-logout-text': '#ffffff',
      '--sidebar-logout-border': 'rgba(255, 255, 255, 0.42)',
      '--hero-bg': 'radial-gradient(circle at 76% 86%, rgba(255, 255, 255, 0.28) 0%, transparent 40%), radial-gradient(circle at 46% 18%, rgba(255, 255, 255, 0.22) 0%, transparent 38%), linear-gradient(102deg, #1ea861 0%, #34b875 24%, #82c49c 45%, #e59dbe 67%, #f874b4 86%, #ff5da9 100%)',
      '--hero-border': 'rgba(255, 255, 255, 0.45)',
      '--hero-text': '#ffffff',
      '--hero-muted': 'rgba(255, 255, 255, 0.94)',
      '--hero-badge-bg': 'rgba(255, 255, 255, 0.24)',
      '--hero-badge-text': '#ffffff',
      '--hero-badge-border': 'rgba(255, 255, 255, 0.45)',
      '--table-header': 'rgba(252, 231, 243, 0.8)',
      '--primary': '#ec4899',
      '--primary-hover': '#db2777',
      '--primary-soft': '#fce7f3',
      '--primary-fg': '#ffffff',
      '--primary-gradient': 'linear-gradient(135deg, #f43f97 0%, #db2777 100%)',
      '--primary-shadow': '0 4px 16px rgba(236, 72, 153, 0.38)',
      '--theme-active-bg': 'linear-gradient(90deg, #a7f3d0 0%, #f9a8d4 100%)',
      '--theme-active-fg': '#0f172a',
      '--pill-bg': 'rgba(255, 255, 255, 0.86)',
      '--pill-border': 'rgba(255, 255, 255, 0.92)',
      '--pill-text': '#1f2937',
      '--secondary': '#22c55e',
      '--text': '#111827',
      '--muted': '#374151',
      '--success': '#059669',
      '--success-bg': '#d1fae5',
      '--danger': '#e11d48',
      '--danger-bg': '#ffe4e6',
      '--warning': '#d97706',
      '--warning-bg': '#fef3c7',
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
  const schemeValue = palet.colorScheme === 'light' ? 'only light' : 'dark';
  root.setAttribute('data-theme', palet.mod);
  root.style.colorScheme = schemeValue;

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', schemeValue);
  }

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
