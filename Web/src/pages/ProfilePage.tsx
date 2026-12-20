import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Camera, CheckCircle2, KeyRound, Lock, Package, Star, Upload, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  authApi,
  formatTRY,
  formatTurkishDate,
  mediaApi,
  profileApi,
  sellersApi,
} from '../lib/api';
import { prepareImageForUpload } from '../lib/imageUpload';
import { ListingCard } from '../components/ListingCard';
import { Badge, Button, Card, Input, Skeleton } from '../components/ui';

type ProfilTab = 'aktif' | 'gecmis' | 'degerlendirmeler';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<ProfilTab>('aktif');
  const [adSoyad, setAdSoyad] = useState('');
  const [ogrenciNo, setOgrenciNo] = useState('');
  const [bolum, setBolum] = useState('');
  const [universite, setUniversite] = useState('');
  const [profilFotoUrl, setProfilFotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [mevcutSifre, setMevcutSifre] = useState('');
  const [yeniSifre, setYeniSifre] = useState('');
  const [yeniSifreTekrar, setYeniSifreTekrar] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const [passFeedback, setPassFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setAdSoyad(user.adSoyad);
      setOgrenciNo(user.ogrenciNo ?? '');
      setBolum(user.bolum);
      setUniversite(user.universite);
      setProfilFotoUrl(user.profilFotoUrl);
    }
  }, [user]);

  const summaryQuery = useQuery({
    queryKey: ['profile', 'summary'],
    queryFn: profileApi.summary,
    enabled: Boolean(user),
  });

  const activeListingsQuery = useQuery({
    queryKey: ['profile', 'listings', 'Aktif'],
    queryFn: () => profileApi.listings('Aktif'),
    enabled: Boolean(user),
  });

  const pastListingsQuery = useQuery({
    queryKey: ['profile', 'listings', 'Gecmis'],
    queryFn: () => profileApi.listings('Gecmis'),
    enabled: Boolean(user),
  });

  const reviewsQuery = useQuery({
    queryKey: ['sellers', user?.kullaniciId, 'reviews'],
    queryFn: () => sellersApi.reviews(user!.kullaniciId),
    enabled: Boolean(user),
  });

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setFeedback(null);
    setUploading(true);
    try {
      const hazirDosya = await prepareImageForUpload(file, 640, 0.85);
      const res = await mediaApi.upload(hazirDosya);
      setProfilFotoUrl(res.url);

      // Telefonda tek dokunuşla güncellenmesi için profil fotoğrafını anında kaydet
      await profileApi.update({
        adSoyad: user.adSoyad,
        ogrenciNo: user.ogrenciNo,
        universite: user.universite,
        bolum: user.bolum,
        profilFotoUrl: res.url,
      });
      await refreshUser();
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
      setFeedback({ type: 'ok', text: 'Profil fotoğrafın güncellendi.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Fotoğraf yüklenemedi.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await profileApi.update({
        adSoyad: adSoyad.trim(),
        ogrenciNo: ogrenciNo.trim() || null,
        universite: universite.trim(),
        bolum: bolum.trim(),
        profilFotoUrl,
      });
      await refreshUser();
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
      setFeedback({
        type: 'ok',
        text: isAdmin ? 'Profil bilgilerin başarıyla güncellendi.' : 'Profil fotoğrafın güncellendi.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Profil güncellenemedi.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  const isAdmin = user.rol === 'Yonetici';
  const summary = summaryQuery.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Üst Özet Kartı */}
      <Card className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <label
              className="relative h-16 w-16 shrink-0 cursor-pointer group"
              title="Profil fotoğrafını değiştir"
            >
              <div className="h-full w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--primary)]/15 flex items-center justify-center text-[var(--primary)]">
                {profilFotoUrl ? (
                  <img src={profilFotoUrl} alt={user.adSoyad} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-8 w-8" />
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-[var(--primary)] text-white shadow-sm">
                <Camera className="h-3 w-3" />
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
                disabled={uploading}
              />
            </label>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold">{user.adSoyad}</h1>
                <Badge variant="primary">{user.rol === 'Yonetici' ? 'Yönetici' : 'Öğrenci'}</Badge>
              </div>
              <p className="text-sm text-[var(--muted)]">
                {user.universite ? `${user.universite} • ` : ''}
                {user.bolum}
              </p>
              <p className="text-xs text-[var(--muted)]">
                {user.eposta} • Kayıt: {formatTurkishDate(user.kayitTarihi)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:min-w-[320px]">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-lg font-bold text-[var(--success)]">
                <Award className="h-4 w-4" />
                {summary?.tamamlananSatisSayisi ?? 0}
              </div>
              <p className="text-[11px] text-[var(--muted)]">Tamamlanan Satış</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-lg font-bold text-[var(--warning)]">
                <Star className="h-4 w-4 fill-current" />
                {summary ? summary.ortalamaPuan.toFixed(1) : '0.0'}
              </div>
              <p className="text-[11px] text-[var(--muted)]">Ortalama Puan</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 text-center">
              <div className="text-lg font-bold text-[var(--primary)]">
                {summary?.degerlendirmeSayisi ?? 0}
              </div>
              <p className="text-[11px] text-[var(--muted)]">Değerlendirme</p>
            </div>
          </div>
        </div>
      </Card>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success)]'
              : 'border-[var(--danger)]/30 bg-[var(--danger-bg)] text-[var(--danger)]'
          }`}
        >
          {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          {feedback.text}
        </div>
      )}

      {/* Profili Düzenle */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Profil ve Okul Bilgileri</h2>
            <p className="text-xs text-[var(--muted)]">
              Öğrenci numaran diğer öğrencilere gösterilmez, yalnızca senin hesabında görünür.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-xs font-medium hover:border-[var(--primary)]/50 cursor-pointer">
            <Upload className="h-3.5 w-3.5 text-[var(--primary)]" />
            {uploading ? 'Yükleniyor...' : 'Fotoğraf Değiştir'}
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
              disabled={uploading}
            />
          </label>
        </div>

        {!isAdmin && (
          <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
            <span>
              Sahte hesapları önlemek için ad soyad ve okul bilgileri kayıt sonrası kilitlidir;
              değişiklik gerekiyorsa yöneticiyle iletişime geçebilirsin. Yalnızca profil fotoğrafını
              güncelleyebilirsin.
            </span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium">
              Ad Soyad {!isAdmin && <Lock className="h-3 w-3 text-[var(--muted)]" />}
            </label>
            <Input
              value={adSoyad}
              onChange={(e) => setAdSoyad(e.target.value)}
              disabled={!isAdmin}
              className={!isAdmin ? 'bg-[var(--surface-alt)] text-[var(--muted)] cursor-not-allowed' : ''}
              required
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium">
              Öğrenci No {!isAdmin && <Lock className="h-3 w-3 text-[var(--muted)]" />}
            </label>
            <Input
              value={ogrenciNo}
              onChange={(e) => setOgrenciNo(e.target.value)}
              disabled={!isAdmin}
              className={!isAdmin ? 'bg-[var(--surface-alt)] text-[var(--muted)] cursor-not-allowed' : ''}
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium">
              Bölüm {!isAdmin && <Lock className="h-3 w-3 text-[var(--muted)]" />}
            </label>
            <Input
              value={bolum}
              onChange={(e) => setBolum(e.target.value)}
              disabled={!isAdmin}
              className={!isAdmin ? 'bg-[var(--surface-alt)] text-[var(--muted)] cursor-not-allowed' : ''}
              required
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium">
              Üniversite {!isAdmin && <Lock className="h-3 w-3 text-[var(--muted)]" />}
            </label>
            <Input
              value={universite}
              onChange={(e) => setUniversite(e.target.value)}
              disabled={!isAdmin}
              className={!isAdmin ? 'bg-[var(--surface-alt)] text-[var(--muted)] cursor-not-allowed' : ''}
              required
            />
          </div>

          {isAdmin && (
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" disabled={saving || uploading}>
                {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
              </Button>
            </div>
          )}
        </form>
      </Card>

      {/* Güvenlik ve Şifre Değiştir */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold">Güvenlik ve Şifre Değiştir</h2>
            <p className="text-xs text-[var(--muted)]">
              Hesap güvenliği için güçlü ve en az 8 karakterli bir şifre kullan.
            </p>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setPassFeedback(null);
            if (yeniSifre.length < 8) {
              setPassFeedback({ type: 'err', text: 'Yeni şifre en az 8 karakter olmalıdır.' });
              return;
            }
            if (yeniSifre !== yeniSifreTekrar) {
              setPassFeedback({ type: 'err', text: 'Yeni şifreler birbiriyle eşleşmiyor.' });
              return;
            }
            setChangingPass(true);
            try {
              const res = await authApi.changePassword(mevcutSifre, yeniSifre);
              setMevcutSifre('');
              setYeniSifre('');
              setYeniSifreTekrar('');
              setPassFeedback({ type: 'ok', text: res.mesaj });
            } catch (err) {
              setPassFeedback({
                type: 'err',
                text: err instanceof ApiError ? err.message : 'Şifre değiştirilemedi.',
              });
            } finally {
              setChangingPass(false);
            }
          }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium">Mevcut Şifre</label>
            <Input
              type="password"
              value={mevcutSifre}
              onChange={(e) => setMevcutSifre(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Yeni Şifre (en az 8 karakter)</label>
            <Input
              type="password"
              minLength={8}
              value={yeniSifre}
              onChange={(e) => setYeniSifre(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Yeni Şifre (Tekrar)</label>
            <Input
              type="password"
              minLength={8}
              value={yeniSifreTekrar}
              onChange={(e) => setYeniSifreTekrar(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              required
            />
          </div>

          {passFeedback && (
            <div
              className={`sm:col-span-3 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                passFeedback.type === 'ok'
                  ? 'border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success)]'
                  : 'border-[var(--danger)]/30 bg-[var(--danger-bg)] text-[var(--danger)]'
              }`}
            >
              {passFeedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              {passFeedback.text}
            </div>
          )}

          <div className="sm:col-span-3 flex justify-end">
            <Button type="submit" disabled={changingPass}>
              {changingPass ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Sekmeler: Aktif İlanlar / Geçmiş İlanlar / Değerlendirmeler */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'aktif' as const, label: `Aktif İlanlarım (${activeListingsQuery.data?.length ?? 0})` },
            { id: 'gecmis' as const, label: `Geçmiş İlanlarım (${pastListingsQuery.data?.length ?? 0})` },
            { id: 'degerlendirmeler' as const, label: `Aldığım Değerlendirmeler (${reviewsQuery.data?.length ?? 0})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-alt)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'aktif' && (
          activeListingsQuery.isLoading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
              <Skeleton className="h-56 sm:h-64" />
              <Skeleton className="h-56 sm:h-64" />
            </div>
          ) : activeListingsQuery.data && activeListingsQuery.data.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
              {activeListingsQuery.data.map((ilan) => (
                <ListingCard key={ilan.ilanId} ilan={ilan} />
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center text-sm text-[var(--muted)]">
              Şu an aktif ilanın bulunmuyor.
            </Card>
          )
        )}

        {tab === 'gecmis' && (
          pastListingsQuery.isLoading ? (
            <Skeleton className="h-48" />
          ) : pastListingsQuery.data && pastListingsQuery.data.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
              {pastListingsQuery.data.map((ilan) => (
                <ListingCard key={ilan.ilanId} ilan={ilan} />
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center text-sm text-[var(--muted)]">
              Geçmiş (satılmış/pasif/kaldırılmış) ilanın bulunmuyor.
            </Card>
          )
        )}

        {tab === 'degerlendirmeler' && (
          reviewsQuery.isLoading ? (
            <Skeleton className="h-40" />
          ) : reviewsQuery.data && reviewsQuery.data.length > 0 ? (
            <div className="space-y-3">
              {reviewsQuery.data.map((rev) => (
                <Card key={rev.degerlendirmeId} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">{rev.degerlendirenAdSoyad}</span>
                        <span className="text-[11px] text-[var(--muted)]">
                          {formatTurkishDate(rev.olusturmaTarihi)}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 text-[var(--warning)]">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${idx < rev.puan ? 'fill-current' : 'opacity-25'}`}
                        />
                      ))}
                    </div>
                  </div>
                  {rev.yorum && <p className="text-sm text-[var(--text)]/90">{rev.yorum}</p>}
                  {rev.ilanId && rev.ilanBaslik && (
                    <Link
                      to={`/ilan/${rev.ilanId}`}
                      className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)]/70 p-2.5 transition-colors hover:border-[var(--primary)]/50"
                    >
                      {rev.ilanKapakFotoUrl ? (
                        <img
                          src={rev.ilanKapakFotoUrl}
                          alt={rev.ilanBaslik}
                          className="h-12 w-12 shrink-0 rounded-lg border border-[var(--border)] object-cover bg-[var(--surface)]"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                          Satılan İlan
                        </p>
                        <p className="truncate text-xs font-bold text-[var(--text)]">
                          {rev.ilanBaslik}
                        </p>
                      </div>
                      {rev.ilanTutar !== null && (
                        <span className="shrink-0 text-xs font-extrabold text-[var(--primary)]">
                          {formatTRY(rev.ilanTutar)}
                        </span>
                      )}
                    </Link>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center text-sm text-[var(--muted)]">
              Henüz değerlendirme almadın.
            </Card>
          )
        )}
      </div>
    </div>
  );
}
