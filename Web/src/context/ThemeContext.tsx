import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type TemaModu = 'koyu' | 'acik' | 'pembe-yesil';

const TEMA_ANAHTARI = 'makupazar-tema';

export const TEMA_SECENEKLERI: { mod: TemaModu; ad: string }[] = [
  { mod: 'koyu', ad: 'Koyu' },
  { mod: 'acik', ad: 'Açık' },
  { mod: 'pembe-yesil', ad: 'Pembe-Yeşil' },
];

interface ThemeContextValue {
  tema: TemaModu;
  setTema: (mod: TemaModu) => void;
  cycleTema: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTemaState] = useState<TemaModu>(() => {
    const kayitli = localStorage.getItem(TEMA_ANAHTARI);
    if (kayitli === 'koyu' || kayitli === 'acik' || kayitli === 'pembe-yesil') {
      return kayitli;
    }
    return 'koyu';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema);
    localStorage.setItem(TEMA_ANAHTARI, tema);
  }, [tema]);

  const setTema = (mod: TemaModu) => setTemaState(mod);

  const cycleTema = () => {
    const index = TEMA_SECENEKLERI.findIndex((t) => t.mod === tema);
    const next = TEMA_SECENEKLERI[(index + 1) % TEMA_SECENEKLERI.length];
    setTemaState(next.mod);
  };

  return (
    <ThemeContext.Provider value={{ tema, setTema, cycleTema }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
