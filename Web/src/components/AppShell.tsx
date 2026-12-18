import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Handshake,
  Heart,
  Home,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  PlusCircle,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TEMA_SECENEKLERI, useTheme } from '../context/ThemeContext';
import { messagesApi, notificationsApi } from '../lib/api';
import { Button } from './ui';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
  requiresAuth?: boolean;
  adminOnly?: boolean;
  badge?: number;
}

const SAYFA_BASLIKLARI: { prefix: string; title: string; subtitle: string }[] = [
  { prefix: '/mesajlar', title: 'Mesajlar', subtitle: 'Öğrenciler arası kampüs sohbetleri' },
  { prefix: '/siparisler', title: 'Siparişlerim', subtitle: 'Elden teslim ve karşılıklı onay takibi' },
  { prefix: '/teklifler', title: 'Teklifler & Eşleşmeler', subtitle: 'Fiyat pazarlıkları ve akıllı öneriler' },
  { prefix: '/favoriler', title: 'Favoriler & Bildirimler', subtitle: 'Takip ettiğin ilanlar ve sistem bildirimleri' },
  { prefix: '/siralama', title: 'Satıcı Sıralaması', subtitle: 'En çok satış yapan güvenilir öğrenciler' },
  { prefix: '/profil', title: 'Profilim', subtitle: 'Hesap bilgilerin, ilanların ve puanların' },
  { prefix: '/yonetim', title: 'Yönetim Paneli', subtitle: 'Sistem istatistikleri, kategoriler ve moderasyon' },
  { prefix: '/ilan-ver', title: 'Yeni İlan Oluştur', subtitle: 'Satış veya ihtiyaç ilanı yayınla' },
  { prefix: '/satici/', title: 'Satıcı Profili', subtitle: 'Satıcının aktif ilanları ve değerlendirmeleri' },
  { prefix: '/ilan/', title: 'İlan Detayı', subtitle: 'Ürün bilgileri ve işlem seçenekleri' },
  { prefix: '/giris', title: 'Giriş Yap', subtitle: 'MaküPazar hesabına oturum aç' },
  { prefix: '/kayit', title: 'Kayıt Ol', subtitle: 'Yeni kampüs pazaryeri hesabı oluştur' },
  { prefix: '/', title: 'Ana Sayfa', subtitle: 'MAKÜ kampüs içi ikinci el vitrini' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { tema, temaAdi, setTema } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const conversationsQuery = useQuery({
    queryKey: ['messages', 'conversations'],
    queryFn: messagesApi.conversations,
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const unreadMessages =
    conversationsQuery.data?.reduce((acc, c) => acc + c.okunmamisSayisi, 0) ?? 0;
  const unreadNotifications =
    notificationsQuery.data?.filter((n) => !n.okunduMu).length ?? 0;

  const navItems: NavItem[] = [
    { to: '/', label: 'Ana Sayfa', icon: Home, end: true },
    {
      to: '/mesajlar',
      label: 'Mesajlar',
      icon: MessageSquare,
      requiresAuth: true,
      badge: unreadMessages,
    },
    { to: '/siparisler', label: 'Siparişlerim', icon: Package, requiresAuth: true },
    { to: '/teklifler', label: 'Teklifler', icon: Handshake, requiresAuth: true },
    {
      to: '/favoriler',
      label: 'Favoriler',
      icon: Heart,
      requiresAuth: true,
      badge: unreadNotifications,
    },
    { to: '/siralama', label: 'Satıcı Sıralaması', icon: Trophy },
    { to: '/profil', label: 'Profilim', icon: User, requiresAuth: true },
    {
      to: '/yonetim',
      label: 'Yönetim Paneli',
      icon: ShieldCheck,
      requiresAuth: true,
      adminOnly: true,
    },
  ];

  const visibleItems = navItems.filter((item) => {
    if (item.adminOnly && user?.rol !== 'Yonetici') return false;
    return true;
  });

  const currentHeader =
    SAYFA_BASLIKLARI.find((p) =>
      p.prefix === '/' ? location.pathname === '/' : location.pathname.startsWith(p.prefix)
    ) ?? SAYFA_BASLIKLARI[SAYFA_BASLIKLARI.length - 1];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const renderSidebarContent = (isMobile: boolean) => {
    const compact = !isMobile && collapsed;

    return (
      <div
        className="flex h-full flex-col text-white"
        style={{
          background: 'linear-gradient(180deg, var(--sidebar-top), var(--sidebar-bottom))',
        }}
      >
        {/* Marka & Daraltma */}
        <div className="flex h-16 items-center justify-between px-3.5 border-b border-white/10">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm"
              style={{
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              }}
            >
              M
            </span>
            {!compact && (
              <span className="truncate text-base font-bold tracking-tight">MaküPazar</span>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 cursor-pointer"
              aria-label="Menüyü Kapat"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-lg bg-white/10 p-1.5 text-white/90 hover:bg-white/20 cursor-pointer"
              title={compact ? 'Menüyü Genişlet' : 'Menüyü Daralt'}
            >
              {compact ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Bölümler */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                title={compact ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!compact && <span className="truncate">{item.label}</span>}
                </span>
                {!compact && item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-[var(--secondary)] px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Alt Kampüs Kartı & Çıkış */}
        <div className="space-y-2.5 p-3 border-t border-white/10">
          {!compact && (
            <div
              className="rounded-xl border border-white/15 p-3 text-xs"
              style={{
                background: 'linear-gradient(135deg, var(--sidebar-card), rgba(255,255,255,0.08))',
              }}
            >
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <GraduationCap className="h-4 w-4 shrink-0" />
                <span>MAKÜ Kampüs</span>
              </div>
              <p className="mt-1 truncate text-white/80">
                {user?.bolum || 'Kampüs Platformu'}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-white/75">
                Tema: {temaAdi}
              </p>
            </div>
          )}

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              title="Çıkış Yap"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-medium text-white hover:bg-[var(--danger)] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!compact && <span>Çıkış Yap</span>}
            </button>
          ) : (
            <Link
              to="/giris"
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-3 py-2.5 text-sm font-medium text-white hover:bg-[var(--primary-hover)] transition-colors"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!compact && <span>Giriş Yap</span>}
            </Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Masaüstü Sol Menü */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 md:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobil Çekmece Menü */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Sağ Ana İçerik */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Üst Başlık Çubuğu */}
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 py-2.5 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] md:hidden cursor-pointer"
              aria-label="Menüyü Aç"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold leading-tight sm:text-lg">
                {currentHeader.title}
              </h2>
              <p className="hidden truncate text-xs text-[var(--muted)] sm:block">
                {currentHeader.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Görsel 3 Butonlu Tema Seçici */}
            <div
              role="group"
              aria-label="Tema Seçimi"
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-1"
            >
              {TEMA_SECENEKLERI.map((opt) => {
                const aktif = tema === opt.mod;
                return (
                  <button
                    key={opt.mod}
                    type="button"
                    onClick={() => setTema(opt.mod)}
                    aria-pressed={aktif}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                      aktif
                        ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm'
                        : 'text-[var(--text)] hover:bg-[var(--surface)]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${opt.swatchPrimary} 50%, ${opt.swatchSecondary} 50%)`,
                      }}
                    />
                    <span className="hidden sm:inline">{opt.ad}</span>
                  </button>
                );
              })}
            </div>

            {user && (
              <>
                <Link to="/ilan-ver">
                  <Button size="sm">
                    <PlusCircle className="h-4 w-4" />
                    <span className="hidden sm:inline">İlan Ver</span>
                  </Button>
                </Link>

                <Link
                  to="/favoriler?tab=bildirimler"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] hover:border-[var(--primary)]/50"
                  title="Bildirimler"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[10px] font-bold text-white">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                <Link
                  to="/profil"
                  className="hidden items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-medium hover:border-[var(--primary)]/50 lg:inline-flex"
                >
                  <User className="h-3.5 w-3.5 text-[var(--primary)]" />
                  <span className="max-w-[130px] truncate">{user.adSoyad}</span>
                </Link>
              </>
            )}

            {!user && (
              <div className="flex items-center gap-1.5">
                <Link to="/giris">
                  <Button variant="outline" size="sm">
                    Giriş
                  </Button>
                </Link>
                <Link to="/kayit">
                  <Button size="sm">Kayıt Ol</Button>
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-[var(--border)] bg-[var(--surface)]/60 py-4 text-center text-xs text-[var(--muted)]">
          MaküPazar — Burdur Mehmet Akif Ersoy Üniversitesi Öğrenci Pazaryeri
        </footer>
      </div>
    </div>
  );
}
