import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  adminApi,
  ApiError,
  formatTRY,
  formatTurkishDate,
  listingsApi,
} from '../lib/api';
import { Badge, Button, Card, Input, Skeleton } from '../components/ui';

export function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [kategoriAdi, setKategoriAdi] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [arama, setArama] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isAdmin = user?.rol === 'Yonetici';

  const statsQuery = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminApi.stats,
    enabled: isAdmin,
  });

  const catStatsQuery = useQuery({
    queryKey: ['admin', 'categoryStats'],
    queryFn: adminApi.categoryStats,
    enabled: isAdmin,
  });

  const listingsQuery = useQuery({
    queryKey: ['admin', 'listings'],
    queryFn: adminApi.listings,
    enabled: isAdmin,
  });

  const createCatMutation = useMutation({
    mutationFn: () => adminApi.createCategory(kategoriAdi.trim(), aciklama.trim()),
    onSuccess: (res) => {
      setKategoriAdi('');
      setAciklama('');
      setFeedback({ type: 'ok', text: res.mesaj });
      queryClient.invalidateQueries({ queryKey: ['admin', 'categoryStats'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Kategori eklenemedi.',
      });
    },
  });

  const removeListingMutation = useMutation({
    mutationFn: (id: number) => listingsApi.remove(id),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      queryClient.invalidateQueries({ queryKey: ['admin', 'listings'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'İlan kaldırılamadı.',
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

  const handleCatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!kategoriAdi.trim()) return;
    createCatMutation.mutate();
  };

  const s = statsQuery.data;
  const filteredListings = (listingsQuery.data ?? []).filter((i) => {
    if (!arama.trim()) return true;
    const q = arama.toLowerCase();
    return (
      i.baslik.toLowerCase().includes(q) ||
      i.saticiAdSoyad.toLowerCase().includes(q) ||
      i.kategoriAdi.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success)]'
              : 'border-[var(--danger)]/30 bg-[var(--danger-bg)] text-[var(--danger)]'
          }`}
        >
          {feedback.text}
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

      {/* Kategori Yönetimi & İstatistikleri */}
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

      {/* İlan Moderasyonu */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold">Tüm İlanlar ({filteredListings.length})</h2>
          <Input
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Başlık, satıcı veya kategori ara..."
            className="sm:w-72"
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
                      <Badge>{i.ilanDurumu}</Badge>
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
                    {i.ilanDurumu !== 'Kaldirildi' && (
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={removeListingMutation.isPending}
                        onClick={() => removeListingMutation.mutate(i.ilanId)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Kaldır
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
