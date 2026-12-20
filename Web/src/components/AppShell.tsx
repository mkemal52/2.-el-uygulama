import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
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
  Moon,
  Package,
  PlusCircle,
  ShieldCheck,
  Sun,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TEMA_SECENEKLERI, useTheme, type TemaModu } from '../context/ThemeContext';
import {
  formatTurkishDateTime,
  messagesApi,
  notificationsApi,
} from '../lib/api';
import { Badge, Button } from './ui';
import { BrandIcon, BrandLogo } from './BrandLogo';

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
  { prefix: '/favoriler', title: 'Favorilerim', subtitle: 'Takip ettiğin kampüs ilanları' },
  { prefix: '/siralama', title: 'Satıcı Sıralaması', subtitle: 'En çok satış yapan güvenilir öğrenciler' },
  { prefix: '/profil', title: 'Profilim', subtitle: 'Hesap bilgilerin, ilanların ve puanların' },
  { prefix: '/yonetim', title: 'Yönetim Paneli', subtitle: 'Sistem istatistikleri, kategoriler ve moderasyon' },
  { prefix: '/ilan-ver', title: 'Yeni İlan Oluştur', subtitle: 'Satış veya ihtiyaç ilanı yayınla' },
  { prefix: '/satici/', title: 'Satıcı Profili', subtitle: 'Satıcının aktif ilanları ve değerlendirmeleri' },
  { prefix: '/ilan/', title: 'İlan Detayı', subtitle: 'Ürün bilgileri ve işlem seçenekleri' },
  { prefix: '/giris', title: 'Giriş Yap', subtitle: 'Öğrencidenn hesabına oturum aç' },
  { prefix: '/kayit', title: 'Kayıt Ol', subtitle: 'Üniversite e-postanla yeni hesap oluştur' },
  { prefix: '/eposta-dogrula', title: 'E-posta Doğrulama', subtitle: 'Öğrenci e-posta adresini onayla' },
  { prefix: '/', title: 'Ana Sayfa', subtitle: 'Üniversiteler arası ikinci el vitrini' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { tema, temaAdi, setTema } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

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
    staleTime: 20_000,
    refetchInterval: 30_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (id?: number) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadMessages =
    conversationsQuery.data?.reduce((acc, c) => acc + c.okunmamisSayisi, 0) ?? 0;
  const notifications = notificationsQuery.data ?? [];
  const unreadNotifications = notifications.filter((n) => !n.okunduMu).length;

  useEffect(() => {
    const baseTitle = 'Öğrencidenn — Üniversite Öğrenci Pazaryeri';
    document.title =
      unreadNotifications > 0 ? `(${unreadNotifications}) ${baseTitle}` : baseTitle;
  }, [unreadNotifications]);

  useEffect(() => {
    if (!notifOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen]);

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
    { to: '/favoriler', label: 'Favorilerim', icon: Heart, requiresAuth: true },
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
    setNotifOpen(false);
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const bildirimHedefi = (tur: string): string => {
    switch (tur) {
      case 'Mesaj':
        return '/mesajlar';
      case 'Siparis':
        return '/siparisler';
      case 'Teklif':
        return '/teklifler';
      case 'Eslesme':
        return '/teklifler?sekme=eslesmeler';
      default:
        return '/';
    }
  };

  const renderThemeIcon = (mod: TemaModu, aktif: boolean) => {
    if (mod === 'koyu') {
      return <Moon className={`h-3.5 w-3.5 ${aktif ? '' : 'text-[#6366f1]'}`} />;
    }
    if (mod === 'acik') {
      return <Sun className={`h-3.5 w-3.5 ${aktif ? '' : 'text-amber-500'}`} />;
    }
    return (
      <span className="inline-flex items-center gap-0.5 shrink-0">
        <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e] border border-white/60" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#ec4899] border border-white/60 -ml-1" />
      </span>
    );
  };

  const renderSidebarContent = (isMobile: boolean) => {
    const compact = !isMobile && collapsed;

    return (
      <div
        className="flex h-full flex-col border-r"
        style={{
          background: 'var(--sidebar-bg)',
          color: 'var(--sidebar-text)',
          borderColor: 'var(--sidebar-border)',
        }}
      >
        {/* Marka & Daraltma */}
        <div
          className="flex h-16 items-center justify-between px-3.5 border-b"
          style={{ borderColor: 'var(--sidebar-border)' }}
        >
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center overflow-hidden min-w-0"
          >
            <BrandLogo compact={compact} showTagline />
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-full p-1.5 opacity-80 hover:bg-[var(--sidebar-hover)] cursor-pointer"
              aria-label="Menüyü Kapat"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-full bg-[var(--sidebar-hover)] p-1.5 hover:opacity-80 cursor-pointer"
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
                style={({ isActive }) =>
                  isActive
                    ? {
                        background: 'var(--sidebar-active-bg)',
                        color: 'var(--sidebar-active-fg)',
                        borderColor: 'var(--sidebar-active-border)',
                      }
                    : { borderColor: 'transparent' }
                }
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive ? 'shadow-sm font-semibold' : 'hover:bg-[var(--sidebar-hover)]'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!compact && <span className="truncate">{item.label}</span>}
                </span>
                {!compact && item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-[var(--secondary)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Alt Kampüs Kartı & Çıkış */}
        <div
          className="space-y-2.5 p-3 border-t"
          style={{ borderColor: 'var(--sidebar-border)' }}
        >
          {!compact && (
            <div
              className="rounded-2xl border p-3 text-xs backdrop-blur-md"
              style={{
                background: 'var(--sidebar-card-bg)',
                borderColor: 'var(--sidebar-card-border)',
                color: 'var(--sidebar-card-text)',
              }}
            >
              <div className="flex items-center gap-1.5 font-semibold">
                <GraduationCap className="h-4 w-4 shrink-0" />
                <span>Üniversite Kampüsleri</span>
              </div>
              <p
                className="mt-1 truncate"
                style={{ color: 'var(--sidebar-card-muted)' }}
              >
                {user?.bolum || 'Kampüs Platformu'}
              </p>
              <p
                className="mt-0.5 truncate text-[11px]"
                style={{ color: 'var(--sidebar-card-muted)' }}
              >
                Tema: {temaAdi}
              </p>
            </div>
          )}

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              title="Çıkış Yap"
              style={{
                background: 'var(--sidebar-logout-bg)',
                color: 'var(--sidebar-logout-text)',
                borderColor: 'var(--sidebar-logout-border)',
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium hover:bg-[var(--danger)] hover:text-white hover:border-transparent transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!compact && <span>Çıkış Yap</span>}
            </button>
          ) : (
            <Link
              to="/giris"
              onClick={() => setMobileOpen(false)}
              style={{
                background: 'var(--primary-gradient)',
                boxShadow: 'var(--primary-shadow)',
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-white transition-all hover:opacity-95"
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
    <div className="flex min-h-screen bg-transparent text-[var(--text)]">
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
            className="fixed inset-0 bg-black/50"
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
        <header
          style={{
            background: 'var(--header-bg)',
            borderColor: 'var(--header-border)',
            color: 'var(--header-text)',
          }}
          className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 backdrop-blur-md sm:px-6"
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              style={{
                background: 'var(--pill-bg)',
                borderColor: 'var(--pill-border)',
                color: 'var(--pill-text)',
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border md:hidden cursor-pointer"
              aria-label="Menüyü Aç"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="shrink-0 md:hidden" aria-label="Öğrencidenn Ana Sayfa">
              <BrandIcon className="h-8 w-8" />
            </Link>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold leading-tight tracking-tight sm:text-lg">
                {currentHeader.title}
              </h2>
              <p
                style={{ color: 'var(--header-muted)' }}
                className="hidden truncate text-xs sm:block"
              >
                {currentHeader.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Yuvarlak Pill Tema Seçici */}
            <div
              role="group"
              aria-label="Tema Seçimi"
              className="inline-flex items-center gap-1.5"
            >
              {TEMA_SECENEKLERI.map((opt) => {
                const aktif = tema === opt.mod;
                return (
                  <button
                    key={opt.mod}
                    type="button"
                    onClick={() => setTema(opt.mod)}
                    aria-pressed={aktif}
                    style={
                      aktif
                        ? {
                            background: 'var(--theme-active-bg)',
                            color: 'var(--theme-active-fg)',
                            borderColor: 'transparent',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.10)',
                          }
                        : {
                            background: 'var(--pill-bg)',
                            borderColor: 'var(--pill-border)',
                            color: 'var(--pill-text)',
                          }
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-all cursor-pointer hover:opacity-95"
                  >
                    {renderThemeIcon(opt.mod, aktif)}
                    <span className="hidden sm:inline">{opt.ad}</span>
                  </button>
                );
              })}
            </div>

            {user ? (
              <>
                <Link
                  to="/ilan-ver"
                  style={{
                    background: 'var(--primary-gradient)',
                    boxShadow: 'var(--primary-shadow)',
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white transition-all hover:opacity-95"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span className="hidden sm:inline">İlan Ver</span>
                </Link>

                {/* Sağ Üst Kullanıcı Adı ve Hemen Yanında Bildirim Zili */}
                <div className="flex items-center gap-2">
                  <Link
                    to="/profil"
                    style={{
                      background: 'var(--pill-bg)',
                      borderColor: 'var(--pill-border)',
                      color: 'var(--pill-text)',
                    }}
                    className="inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium hover:opacity-90 transition-all"
                    title="Profilim"
                  >
                    <User className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
                    <span className="hidden max-w-[130px] truncate sm:inline">
                      {user.adSoyad}
                    </span>
                  </Link>

                  <div ref={notifRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setNotifOpen((prev) => !prev)}
                      aria-label="Bildirimler"
                      aria-expanded={notifOpen}
                      style={
                        unreadNotifications > 0
                          ? undefined
                          : {
                              background: 'var(--pill-bg)',
                              borderColor: 'var(--pill-border)',
                              color: 'var(--pill-text)',
                            }
                      }
                      className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all cursor-pointer ${
                        unreadNotifications > 0
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] shadow-sm'
                          : 'hover:opacity-90'
                      }`}
                    >
                      <Bell
                        className={`h-4 w-4 ${
                          unreadNotifications > 0 ? 'animate-bell-ring' : ''
                        }`}
                      />
                      {unreadNotifications > 0 && (
                        <>
                          <span className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full bg-[var(--danger)] opacity-60 animate-ping" />
                          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[10px] font-bold text-white tabular-nums">
                            {unreadNotifications > 9 ? '9+' : unreadNotifications}
                          </span>
                        </>
                      )}
                    </button>

                    {notifOpen && (
                      <div className="animate-dropdown-in absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] shadow-2xl sm:w-96">
                        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold">Bildirimler</span>
                            {unreadNotifications > 0 && (
                              <Badge variant="primary">{unreadNotifications} yeni</Badge>
                            )}
                          </div>
                          {unreadNotifications > 0 && (
                            <button
                              type="button"
                              disabled={markReadMutation.isPending}
                              onClick={() => markReadMutation.mutate(undefined)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                            >
                              <CheckCheck className="h-3.5 w-3.5" />
                              Tümünü Okundu Yap
                            </button>
                          )}
                        </div>

                        <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border)]">
                          {notifications.length > 0 ? (
                            notifications.map((b) => (
                              <button
                                key={b.bildirimId}
                                type="button"
                                onClick={() => {
                                  if (!b.okunduMu) markReadMutation.mutate(b.bildirimId);
                                  setNotifOpen(false);
                                  navigate(bildirimHedefi(b.bildirimTuru));
                                }}
                                className={`flex w-full items-center gap-2 px-4 py-3 text-left transition-colors cursor-pointer ${
                                  !b.okunduMu
                                    ? 'bg-[var(--primary-soft)]/60 hover:bg-[var(--primary-soft)]'
                                    : 'hover:bg-[var(--surface-alt)]'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      {!b.okunduMu && (
                                        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--primary)]" />
                                      )}
                                      <span className="truncate text-xs font-bold">
                                        {b.baslik}
                                      </span>
                                    </div>
                                    <Badge variant={!b.okunduMu ? 'primary' : 'default'}>
                                      {b.bildirimTuru}
                                    </Badge>
                                  </div>
                                  <p className="mt-1 text-xs leading-relaxed text-[var(--text)]/90">
                                    {b.mesaj}
                                  </p>
                                  <p className="mt-1 text-[10px] text-[var(--muted)]">
                                    {formatTurkishDateTime(b.olusturmaTarihi)}
                                  </p>
                                </div>
                                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                              </button>
                            ))
                          ) : (
                            <div className="px-4 py-10 text-center text-xs text-[var(--muted)]">
                              Henüz bildirimin yok.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link to="/giris">
                  <Button variant="outline" size="sm" className="rounded-full">
                    Giriş
                  </Button>
                </Link>
                <Link to="/kayit">
                  <Button size="sm" className="rounded-full">
                    Kayıt Ol
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 pb-16 lg:pb-0">{children}</main>

        <footer className="hidden lg:block border-t border-[var(--border)] bg-[var(--surface)]/70 py-4 text-center text-xs text-[var(--muted)]">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4">
            <span>Öğrencidenn — Tüm Üniversiteler Öğrenci İkinci El Pazaryeri</span>
            <Link to="/sozlesme" className="hover:text-[var(--primary)] hover:underline">
              Kullanıcı Sözleşmesi
            </Link>
            <Link to="/kvkk" className="hover:text-[var(--primary)] hover:underline">
              KVKK &amp; Gizlilik
            </Link>
            <Link to="/yasakli-urunler" className="hover:text-[var(--primary)] hover:underline">
              Yasaklı Ürünler
            </Link>
          </div>
        </footer>

        {/* Mobil Alt Gezinme Çubuğu (Dolap / Letgo tarzı) */}
        <nav
          aria-label="Mobil Gezinme"
          className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 backdrop-blur-md lg:hidden"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[var(--primary)] font-semibold' : 'text-[var(--muted)]'
              }`
            }
          >
            <Home className="h-5 w-5" />
            <span>Vitrin</span>
          </NavLink>

          <NavLink
            to="/favoriler"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[var(--primary)] font-semibold' : 'text-[var(--muted)]'
              }`
            }
          >
            <Heart className="h-5 w-5" />
            <span>Favori</span>
          </NavLink>

          <NavLink
            to="/ilan-ver"
            className="flex flex-col items-center justify-center -mt-4 gap-0.5 text-[10px] font-semibold text-[var(--primary)]"
          >
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full text-white shadow-md"
              style={{
                background: 'var(--primary-gradient)',
                boxShadow: 'var(--primary-shadow)',
              }}
            >
              <PlusCircle className="h-5 w-5" />
            </span>
            <span>İlan Ver</span>
          </NavLink>

          <NavLink
            to="/mesajlar"
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[var(--primary)] font-semibold' : 'text-[var(--muted)]'
              }`
            }
          >
            <MessageSquare className="h-5 w-5" />
            <span>Mesaj</span>
            {unreadMessages > 0 && (
              <span className="absolute right-1.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[9px] font-bold text-white">
                {unreadMessages > 9 ? '9+' : unreadMessages}
              </span>
            )}
          </NavLink>

          <NavLink
            to={user ? '/profil' : '/giris'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[var(--primary)] font-semibold' : 'text-[var(--muted)]'
              }`
            }
          >
            <User className="h-5 w-5" />
            <span>{user ? 'Profil' : 'Giriş'}</span>
          </NavLink>
        </nav>
      </div>
    </div>
  );
}
