import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Menu, Palette, PlusCircle, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TEMA_SECENEKLERI, useTheme, type TemaModu } from '../context/ThemeContext';
import { Button } from './ui';

export function Navbar() {
  const { user, logout } = useAuth();
  const { tema, setTema } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[var(--primary)]/15 text-[var(--primary)]'
        : 'text-[var(--muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">MaküPazar</span>
            <span className="hidden text-[11px] text-[var(--muted)] sm:block">
              Kampüs İkinci El Pazaryeri
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Vitrin
          </NavLink>
          {user && (
            <>
              <NavLink to="/favoriler" className={navLinkClass}>
                <Heart className="h-4 w-4" />
                Favorilerim
              </NavLink>
              <NavLink to="/ilan-ver" className={navLinkClass}>
                <PlusCircle className="h-4 w-4" />
                İlan Ver
              </NavLink>
            </>
          )}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <div className="relative flex items-center">
            <Palette className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--muted)]" />
            <select
              aria-label="Tema Seçimi"
              value={tema}
              onChange={(e) => setTema(e.target.value as TemaModu)}
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--input)] pl-8 pr-3 text-xs font-medium text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            >
              {TEMA_SECENEKLERI.map((opt) => (
                <option key={opt.mod} value={opt.mod}>
                  {opt.ad}
                </option>
              ))}
            </select>
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-xs">
                <User className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span className="max-w-[140px] truncate font-medium">{user.adSoyad}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout} title="Çıkış Yap">
                <LogOut className="h-4 w-4" />
                Çıkış
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/giris">
                <Button variant="ghost" size="sm">
                  Giriş Yap
                </Button>
              </Link>
              <Link to="/kayit">
                <Button size="sm">Kayıt Ol</Button>
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] md:hidden"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Menüyü Aç"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
              Vitrin
            </NavLink>
            {user && (
              <>
                <NavLink
                  to="/favoriler"
                  className={navLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  <Heart className="h-4 w-4" />
                  Favorilerim
                </NavLink>
                <NavLink
                  to="/ilan-ver"
                  className={navLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  <PlusCircle className="h-4 w-4" />
                  İlan Ver
                </NavLink>
              </>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
              <span className="text-xs text-[var(--muted)]">Tema</span>
              <select
                value={tema}
                onChange={(e) => setTema(e.target.value as TemaModu)}
                className="h-8 rounded-lg border border-[var(--border)] bg-[var(--input)] px-2 text-xs text-[var(--text)]"
              >
                {TEMA_SECENEKLERI.map((opt) => (
                  <option key={opt.mod} value={opt.mod}>
                    {opt.ad}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-medium">{user.adSoyad}</span>
                <Button variant="danger" size="sm" onClick={handleLogout}>
                  Çıkış Yap
                </Button>
              </div>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link to="/giris" className="flex-1" onClick={() => setMenuOpen(false)}>
                  <Button variant="outline" className="w-full" size="sm">
                    Giriş Yap
                  </Button>
                </Link>
                <Link to="/kayit" className="flex-1" onClick={() => setMenuOpen(false)}>
                  <Button className="w-full" size="sm">
                    Kayıt Ol
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
