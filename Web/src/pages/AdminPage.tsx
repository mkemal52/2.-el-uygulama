import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Edit3,
  MailCheck,
  MailX,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  ShieldOff,
  Tag,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  adminApi,
  ApiError,
  formatTRY,
  formatTurkishDate,
  universitiesApi,
  type YoneticiKullaniciDto,
} from '../lib/api';
import { SearchableSelect, type SearchableOption } from '../components/SearchableSelect';
import { Badge, Button, Card, Input, Skeleton } from '../components/ui';

type AdminTab = 'kullanicilar' | 'ilanlar' | 'kategoriler';
type UserFilter = 'Tumu' | 'Aktif' | 'Pasif' | 'OnayBekleyen' | 'Yonetici';
type ListingFilter = 'Tumu' | 'Aktif' | 'Pasif' | 'Satildi' | 'Kaldirildi';

export function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<AdminTab>('kullanicilar');
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<UserFilter>('Tumu');
  const [listingSearch, setListingSearch] = useState('');
  const [listingFilter, setListingFilter] = useState<ListingFilter>('Tumu');
  const [kategoriAdi, setKategoriAdi] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [editingUser, setEditingUser] = useState<YoneticiKullaniciDto | null>(null);
  const [editAdSoyad, setEditAdSoyad] = useState('');
  const [editOgrenciNo, setEditOgrenciNo] = useState('');
  const [editUniversite, setEditUniversite] = useState('');
  const [editBolum, setEditBolum] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isAdmin = user?.rol === 'Yonetici';

  const statsQuery = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminApi.stats,
    enabled: isAdmin,
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: adminApi.users,
    enabled: isAdmin,
  });

  const listingsQuery = useQuery({
    queryKey: ['admin', 'listings'],
    queryFn: adminApi.listings,
    enabled: isAdmin,
  });

  const catStatsQuery = useQuery({
    queryKey: ['admin', 'categoryStats'],
    queryFn: adminApi.categoryStats,
    enabled: isAdmin,
  });

  const directoryQuery = useQuery({
    queryKey: ['universities', 'directory'],
    queryFn: universitiesApi.directory,
    enabled: isAdmin,
    staleTime: 10 * 60 * 1000,
  });

  const adminUnivOptions = useMemo<SearchableOption[]>(() => {
    const dir = directoryQuery.data?.universiteler ?? [];
    const options: SearchableOption[] = dir.map((u) => ({
      value: u.ad,
      label: u.ad,
      sublabel: u.sehir,
    }));
    const trimmed = editUniversite.trim();
    if (
      trimmed &&
      !options.some((o) => o.value.toLocaleLowerCase('tr-TR') === trimmed.toLocaleLowerCase('tr-TR'))
    ) {
      options.unshift({ value: trimmed, label: trimmed, badge: 'Mevcut' });
    }
    return options;
  }, [directoryQuery.data?.universiteler, editUniversite]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin'] });
    queryClient.invalidateQueries({ queryKey: ['listings'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const userStatusMutation = useMutation({
    mutationFn: ({ id, aktifMi }: { id: number; aktifMi: boolean }) =>
      adminApi.setUserStatus(id, aktifMi),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Kullanıcı durumu güncellenemedi.',
      });
    },
  });

  const userRoleMutation = useMutation({
    mutationFn: ({ id, rol }: { id: number; rol: 'Ogrenci' | 'Yonetici' }) =>
      adminApi.setUserRole(id, rol),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Kullanıcı rolü güncellenemedi.',
      });
    },
  });

  const userVerifyMutation = useMutation({
    mutationFn: ({ id, onayli }: { id: number; onayli: boolean }) =>
      adminApi.setUserEmailVerified(id, onayli),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'E-posta onay durumu güncellenemedi.',
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: () =>
      adminApi.updateUser(editingUser!.kullaniciId, {
        adSoyad: editAdSoyad.trim(),
        ogrenciNo: editOgrenciNo.trim() || null,
        universite: editUniversite.trim(),
        bolum: editBolum.trim(),
      }),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      setEditingUser(null);
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Kullanıcı güncellenemedi.',
      });
    },
  });

  const listingStatusMutation = useMutation({
    mutationFn: ({ id, durum }: { id: number; durum: 'Aktif' | 'Pasif' | 'Kaldirildi' }) =>
      adminApi.setListingStatus(id, durum),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'İlan durumu güncellenemedi.',
      });
    },
  });

  const createCatMutation = useMutation({
    mutationFn: () => adminApi.createCategory(kategoriAdi.trim(), aciklama.trim()),
    onSuccess: (res) => {
      setKategoriAdi('');
      setAciklama('');
      setFeedback({ type: 'ok', text: res.mesaj });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Kategori eklenemedi.',
      });
    },
  });

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card className="p-8 text-center space-y-3">
          <ShieldCheck className="mx-auto h-10 w-10 text-[var(--danger)]" />
          <h1 className="text-lg font-bold">Yetkisiz Erişim</h1>
          <p className="text-sm text-[var(--muted)]">
            Bu alan yalnızca yönetici yetkisine sahip hesaplar içindir.
          </p>
          <Link to="/">
            <Button variant="outline">Ana Sayfaya Dön</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const openEditModal = (u: YoneticiKullaniciDto) => {
    setEditingUser(u);
    setEditAdSoyad(u.adSoyad);
    setEditOgrenciNo(u.ogrenciNo ?? '');
    setEditUniversite(u.universite);
    setEditBolum(u.bolum);
  };

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    updateUserMutation.mutate();
  };

  const handleCatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!kategoriAdi.trim()) return;
    createCatMutation.mutate();
  };

  const users = usersQuery.data ?? [];
  const filteredUsers = users.filter((u) => {
    if (userFilter === 'Aktif' && !u.aktifMi) return false;
    if (userFilter === 'Pasif' && u.aktifMi) return false;
    if (userFilter === 'OnayBekleyen' && u.epostaDogrulandiMi) return false;
    if (userFilter === 'Yonetici' && u.rol !== 'Yonetici') return false;

    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.adSoyad.toLowerCase().includes(q) ||
      u.eposta.toLowerCase().includes(q) ||
      (u.ogrenciNo ?? '').toLowerCase().includes(q) ||
      u.universite.toLowerCase().includes(q) ||
      u.bolum.toLowerCase().includes(q)
    );
  });

  const listings = listingsQuery.data ?? [];
  const filteredListings = listings.filter((i) => {
    if (listingFilter !== 'Tumu' && i.ilanDurumu !== listingFilter) return false;
    if (!listingSearch.trim()) return true;
    const q = listingSearch.toLowerCase();
    return (
      i.baslik.toLowerCase().includes(q) ||
      i.saticiAdSoyad.toLowerCase().includes(q) ||
      i.kategoriAdi.toLowerCase().includes(q)
    );
  });

  const s = statsQuery.data;
  const userMutating =
    userStatusMutation.isPending || userRoleMutation.isPending || userVerifyMutation.isPending;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Yönetim Paneli</h1>
            <p className="text-xs text-[var(--muted)]">
              Kullanıcıları, ilanları ve kategorileri buradan yönetebilirsin.
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={invalidateAll}>
          <RefreshCw className="h-3.5 w-3.5" />
          Yenile
        </Button>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success)]'
              : 'border-[var(--danger)]/30 bg-[var(--danger-bg)] text-[var(--danger)]'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Genel KPI Kartları */}
      {statsQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        s && (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs text-[var(--muted)]">Aktif Kullanıcı</p>
              <p className="mt-1 text-2xl font-extrabold">{s.toplamKullanici}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--muted)]">Aktif / Satılan İlan</p>
              <p className="mt-1 text-2xl font-extrabold">
                {s.aktifIlanSayisi}{' '}
                <span className="text-sm font-normal text-[var(--muted)]">
                  / {s.satilanIlanSayisi}
                </span>
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--muted)]">Tamamlanan Sipariş</p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--success)]">
                {s.tamamlananSiparisSayisi}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--muted)]">Toplam İşlem Hacmi</p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--primary)]">
                {formatTRY(s.toplamIslemHacmi)}
              </p>
            </Card>
          </div>
        )
      )}

      {/* Sekme Çubuğu */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'kullanicilar' as const, label: `Kullanıcılar (${users.length})`, icon: Users },
          { id: 'ilanlar' as const, label: `İlanlar (${listings.length})`, icon: Package },
          {
            id: 'kategoriler' as const,
            label: `Kategoriler (${catStatsQuery.data?.length ?? 0})`,
            icon: Tag,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-alt)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Sekme 1: Kullanıcı Yönetimi */}
      {tab === 'kullanicilar' && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'Tumu', label: 'Tümü' },
                  { id: 'Aktif', label: 'Aktif' },
                  { id: 'Pasif', label: 'Pasif' },
                  { id: 'OnayBekleyen', label: 'Onay Bekleyen' },
                  { id: 'Yonetici', label: 'Yönetici' },
                ] as { id: UserFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    userFilter === f.id
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                      : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <Input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Ad soyad, e-posta, kullanıcı adı veya okul ara..."
              className="lg:w-80"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--table-header)] text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2.5">Kullanıcı</th>
                  <th className="px-3 py-2.5">Öğrenci No / Kullanıcı Adı</th>
                  <th className="px-3 py-2.5">Üniversite / Bölüm</th>
                  <th className="px-3 py-2.5">İlan</th>
                  <th className="px-3 py-2.5">Durum &amp; Rol</th>
                  <th className="px-3 py-2.5">Kayıt</th>
                  <th className="px-3 py-2.5 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredUsers.map((u) => {
                  const isSelf = u.kullaniciId === user?.kullaniciId;
                  return (
                    <tr key={u.kullaniciId} className="hover:bg-[var(--surface-alt)]">
                      <td className="px-3 py-2.5">
                        <div className="font-semibold">{u.adSoyad}</div>
                        <div className="text-[11px] text-[var(--muted)]">{u.eposta}</div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px]">
                        {u.ogrenciNo ?? '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium">{u.universite}</div>
                        <div className="text-[11px] text-[var(--muted)]">{u.bolum}</div>
                      </td>
                      <td className="px-3 py-2.5 font-semibold">{u.ilanSayisi}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant={u.aktifMi ? 'success' : 'danger'}>
                            {u.aktifMi ? 'Aktif' : 'Pasif'}
                          </Badge>
                          <Badge variant={u.epostaDogrulandiMi ? 'primary' : 'warning'}>
                            {u.epostaDogrulandiMi ? 'Doğrulandı' : 'Onay Bekliyor'}
                          </Badge>
                          <Badge variant={u.rol === 'Yonetici' ? 'primary' : 'default'}>
                            {u.rol === 'Yonetici' ? 'Yönetici' : 'Öğrenci'}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[var(--muted)]">
                        {formatTurkishDate(u.kayitTarihi)}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(u)}
                            title="Bilgileri düzenle"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Düzenle
                          </Button>

                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={userMutating}
                            onClick={() =>
                              userVerifyMutation.mutate({
                                id: u.kullaniciId,
                                onayli: !u.epostaDogrulandiMi,
                              })
                            }
                            title={u.epostaDogrulandiMi ? 'E-posta onayını kaldır' : 'E-postayı onayla'}
                          >
                            {u.epostaDogrulandiMi ? (
                              <>
                                <MailX className="h-3.5 w-3.5" />
                                Onayı Kaldır
                              </>
                            ) : (
                              <>
                                <MailCheck className="h-3.5 w-3.5" />
                                Onayla
                              </>
                            )}
                          </Button>

                          {!isSelf && (
                            <>
                              <Button
                                size="sm"
                                variant={u.aktifMi ? 'danger' : 'secondary'}
                                disabled={userMutating}
                                onClick={() =>
                                  userStatusMutation.mutate({
                                    id: u.kullaniciId,
                                    aktifMi: !u.aktifMi,
                                  })
                                }
                              >
                                {u.aktifMi ? (
                                  <>
                                    <UserX className="h-3.5 w-3.5" />
                                    Pasife Al
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5" />
                                    Aktifleştir
                                  </>
                                )}
                              </Button>

                              <Button
                                size="sm"
                                variant="outline"
                                disabled={userMutating}
                                onClick={() =>
                                  userRoleMutation.mutate({
                                    id: u.kullaniciId,
                                    rol: u.rol === 'Yonetici' ? 'Ogrenci' : 'Yonetici',
                                  })
                                }
                              >
                                {u.rol === 'Yonetici' ? (
                                  <>
                                    <ShieldOff className="h-3.5 w-3.5" />
                                    Öğrenci Yap
                                  </>
                                ) : (
                                  <>
                                    <Shield className="h-3.5 w-3.5" />
                                    Yönetici Yap
                                  </>
                                )}
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-[var(--muted)]">
                      Filtreye uyan kullanıcı bulunamadı.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Sekme 2: İlan Moderasyonu */}
      {tab === 'ilanlar' && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'Tumu', label: 'Tümü' },
                  { id: 'Aktif', label: 'Aktif' },
                  { id: 'Pasif', label: 'Pasif' },
                  { id: 'Satildi', label: 'Satıldı' },
                  { id: 'Kaldirildi', label: 'Kaldırıldı' },
                ] as { id: ListingFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setListingFilter(f.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    listingFilter === f.id
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                      : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <Input
              value={listingSearch}
              onChange={(e) => setListingSearch(e.target.value)}
              placeholder="Başlık, satıcı veya kategori ara..."
              className="lg:w-72"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--table-header)] text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2.5">Başlık</th>
                  <th className="px-3 py-2.5">Kategori</th>
                  <th className="px-3 py-2.5">Tür / Durum</th>
                  <th className="px-3 py-2.5">Tutar</th>
                  <th className="px-3 py-2.5">Satıcı</th>
                  <th className="px-3 py-2.5">Tarih</th>
                  <th className="px-3 py-2.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredListings.map((i) => (
                  <tr key={i.ilanId} className="hover:bg-[var(--surface-alt)]">
                    <td className="px-3 py-2.5 font-medium">
                      <Link to={`/ilan/${i.ilanId}`} className="hover:text-[var(--primary)]">
                        {i.baslik}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">{i.kategoriAdi}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-1">
                        <Badge variant={i.ilanTuru === 'SATIS' ? 'primary' : 'warning'}>
                          {i.ilanTuru}
                        </Badge>
                        <Badge
                          variant={
                            i.ilanDurumu === 'Aktif'
                              ? 'success'
                              : i.ilanDurumu === 'Kaldirildi'
                                ? 'danger'
                                : 'default'
                          }
                        >
                          {i.ilanDurumu}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-semibold">{formatTRY(i.tutar)}</td>
                    <td className="px-3 py-2.5">
                      {i.saticiAdSoyad}
                      {i.saticiOgrenciNo ? ` (${i.saticiOgrenciNo})` : ''}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--muted)]">
                      {formatTurkishDate(i.olusturmaTarihi)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link to={`/ilan/${i.ilanId}/duzenle`}>
                          <Button size="sm" variant="outline">
                            <Edit3 className="h-3.5 w-3.5" />
                            Düzenle
                          </Button>
                        </Link>
                        {i.ilanDurumu !== 'Aktif' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={listingStatusMutation.isPending}
                            onClick={() =>
                              listingStatusMutation.mutate({ id: i.ilanId, durum: 'Aktif' })
                            }
                          >
                            <PlayCircle className="h-3.5 w-3.5" />
                            Yayına Al
                          </Button>
                        )}
                        {i.ilanDurumu === 'Aktif' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={listingStatusMutation.isPending}
                            onClick={() =>
                              listingStatusMutation.mutate({ id: i.ilanId, durum: 'Pasif' })
                            }
                          >
                            <PauseCircle className="h-3.5 w-3.5" />
                            Pasife Al
                          </Button>
                        )}
                        {i.ilanDurumu !== 'Kaldirildi' && (
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={listingStatusMutation.isPending}
                            onClick={() =>
                              listingStatusMutation.mutate({ id: i.ilanId, durum: 'Kaldirildi' })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Kaldır
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredListings.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-[var(--muted)]">
                      Filtreye uyan ilan bulunamadı.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Sekme 3: Kategori Yönetimi & İstatistikleri */}
      {tab === 'kategoriler' && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-bold">Kategori İstatistikleri ve Yeni Kategori</h2>
              <p className="text-xs text-[var(--muted)]">
                Kategori bazlı aktif ilan sayıları ve ortalama satış fiyatları
              </p>
            </div>

            <form onSubmit={handleCatSubmit} className="flex flex-wrap gap-2">
              <Input
                value={kategoriAdi}
                onChange={(e) => setKategoriAdi(e.target.value)}
                placeholder="Yeni kategori adı"
                className="w-48"
                required
              />
              <Input
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                placeholder="Açıklama (isteğe bağlı)"
                className="w-56"
              />
              <Button type="submit" size="sm" disabled={createCatMutation.isPending}>
                <Plus className="h-4 w-4" />
                Ekle
              </Button>
            </form>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--table-header)] text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2.5">Kategori</th>
                  <th className="px-3 py-2.5">Toplam</th>
                  <th className="px-3 py-2.5">Aktif Satış</th>
                  <th className="px-3 py-2.5">Aktif İhtiyaç</th>
                  <th className="px-3 py-2.5">Ort. Fiyat</th>
                  <th className="px-3 py-2.5">Min / Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {catStatsQuery.data?.map((k) => (
                  <tr key={k.kategoriId} className="hover:bg-[var(--surface-alt)]">
                    <td className="px-3 py-2.5 font-semibold">{k.kategoriAdi}</td>
                    <td className="px-3 py-2.5">{k.toplamIlanSayisi}</td>
                    <td className="px-3 py-2.5">{k.aktifSatisSayisi}</td>
                    <td className="px-3 py-2.5">{k.aktifIhtiyacSayisi}</td>
                    <td className="px-3 py-2.5">{formatTRY(k.ortalamaSatisFiyati)}</td>
                    <td className="px-3 py-2.5 text-[var(--muted)]">
                      {formatTRY(k.enDusukSatisFiyati)} / {formatTRY(k.enYuksekSatisFiyati)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Kullanıcı Düzenleme Modalı */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-md overflow-visible p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Kullanıcı Bilgilerini Düzenle</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--muted)]">{editingUser.eposta}</p>

            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Ad Soyad</label>
                <Input
                  value={editAdSoyad}
                  onChange={(e) => setEditAdSoyad(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Öğrenci No / Kullanıcı Adı
                </label>
                <Input
                  value={editOgrenciNo}
                  onChange={(e) => setEditOgrenciNo(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Üniversite</label>
                <SearchableSelect
                  options={adminUnivOptions}
                  value={editUniversite}
                  onChange={setEditUniversite}
                  placeholder="Üniversite seçin..."
                  searchPlaceholder="Üniversite veya şehir yaz..."
                  emptyText="Üniversite bulunamadı."
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Bölüm</label>
                <Input
                  value={editBolum}
                  onChange={(e) => setEditBolum(e.target.value)}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingUser(null)}
                >
                  İptal
                </Button>
                <Button type="submit" disabled={updateUserMutation.isPending}>
                  {updateUserMutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
