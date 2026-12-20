import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  categoriesApi,
  listingsApi,
  mediaApi,
  universitiesApi,
} from '../lib/api';
import { prepareImageForUpload } from '../lib/imageUpload';
import { SearchableSelect } from '../components/SearchableSelect';
import { Button, Card, Input, Select, Textarea } from '../components/ui';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function ListingFormPage() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const ilanId = id ? Number(id) : 0;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [ilanTuru, setIlanTuru] = useState<'SATIS' | 'IHTIYAC'>('SATIS');
  const [kategoriId, setKategoriId] = useState<string>('');
  const [baslik, setBaslik] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [tutar, setTutar] = useState('');
  const [urunDurumu, setUrunDurumu] = useState('Iyi');
  const [ilanDurumu, setIlanDurumu] = useState('Aktif');
  const [sehir, setSehir] = useState('');
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [fotoKaldirildi, setFotoKaldirildi] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hydratedIlanIdRef = useRef<number | null>(null);
  const uploadSeqRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const directoryQuery = useQuery({
    queryKey: ['universities', 'directory'],
    queryFn: universitiesApi.directory,
    staleTime: 10 * 60 * 1000,
  });

  const cityOptions = useMemo(
    () => (directoryQuery.data?.sehirler ?? []).map((c) => ({ value: c, label: c })),
    [directoryQuery.data?.sehirler]
  );

  const existingQuery = useQuery({
    queryKey: ['listing', ilanId],
    queryFn: () => listingsApi.get(ilanId),
    enabled: isEdit && Number.isFinite(ilanId) && ilanId > 0,
  });

  useEffect(() => {
    if (!isEdit && categoriesQuery.data?.length && !kategoriId) {
      setKategoriId(String(categoriesQuery.data[0].kategoriId));
    }
  }, [isEdit, categoriesQuery.data, kategoriId]);

  useEffect(() => {
    if (!isEdit && !sehir && user?.universite && directoryQuery.data?.universiteler) {
      const matched = directoryQuery.data.universiteler.find(
        (u) => u.ad.toLocaleLowerCase('tr-TR') === user.universite.toLocaleLowerCase('tr-TR')
      );
      if (matched?.sehir) setSehir(matched.sehir);
    }
  }, [isEdit, sehir, user?.universite, directoryQuery.data?.universiteler]);

  useEffect(() => {
    if (!isEdit) {
      hydratedIlanIdRef.current = null;
      return;
    }
    if (existingQuery.data && hydratedIlanIdRef.current !== existingQuery.data.ilanId) {
      const d = existingQuery.data;
      hydratedIlanIdRef.current = d.ilanId;
      setIlanTuru(d.ilanTuru);
      setKategoriId(String(d.kategoriId));
      setBaslik(d.baslik);
      setAciklama(d.aciklama);
      setTutar(String(d.ilanTuru === 'SATIS' ? (d.fiyat ?? '') : (d.maksimumButce ?? '')));
      setUrunDurumu(d.urunDurumu ?? 'Iyi');
      setIlanDurumu(d.ilanDurumu);
      setSehir(d.sehir ?? '');
      setFotoUrl(d.kapakFotoUrl ?? d.fotograflar[0]?.url ?? null);
      setFotoKaldirildi(false);
    }
  }, [isEdit, existingQuery.data]);

  const handleRemovePhoto = () => {
    uploadSeqRef.current += 1;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setUploading(false);
    setFotoUrl(null);
    setFotoKaldirildi(true);
    setError(null);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const seq = ++uploadSeqRef.current;
    setError(null);
    setUploading(true);
    try {
      const hazirDosya = await prepareImageForUpload(file, 1400, 0.84);
      if (uploadSeqRef.current !== seq) return;
      if (hazirDosya.size > MAX_FILE_BYTES) {
        setError('Görsel boyutu en fazla 5 MB olabilir.');
        return;
      }
      const res = await mediaApi.upload(hazirDosya);
      if (uploadSeqRef.current !== seq) return;
      setFotoUrl(res.url);
      setFotoKaldirildi(false);
    } catch (err) {
      if (uploadSeqRef.current !== seq) return;
      setError(err instanceof ApiError ? err.message : 'Görsel yüklenemedi.');
    } finally {
      if (uploadSeqRef.current === seq) {
        setUploading(false);
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedTutar = Number(tutar);
    if (!kategoriId) {
      setError('Lütfen bir kategori seçin.');
      return;
    }
    if (baslik.trim().length < 3) {
      setError('İlan başlığı en az 3 karakter olmalıdır.');
      return;
    }
    if (aciklama.trim().length < 5) {
      setError('Açıklama en az 5 karakter olmalıdır.');
      return;
    }
    if (!Number.isFinite(parsedTutar) || parsedTutar <= 0) {
      setError('Lütfen 0’dan büyük geçerli bir tutar girin.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await listingsApi.update(ilanId, {
          kategoriId: Number(kategoriId),
          baslik: baslik.trim(),
          aciklama: aciklama.trim(),
          fiyat: ilanTuru === 'SATIS' ? parsedTutar : null,
          maksimumButce: ilanTuru === 'IHTIYAC' ? parsedTutar : null,
          urunDurumu: ilanTuru === 'SATIS' ? urunDurumu : null,
          ilanDurumu,
          fotoUrl,
          fotografiKaldir: fotoKaldirildi && !fotoUrl,
          sehir: sehir || null,
        });
        await queryClient.invalidateQueries({ queryKey: ['listings'] });
        await queryClient.invalidateQueries({ queryKey: ['listing', ilanId] });
        navigate(`/ilan/${ilanId}`);
      } else {
        const res = await listingsApi.create({
          kategoriId: Number(kategoriId),
          ilanTuru,
          baslik: baslik.trim(),
          aciklama: aciklama.trim(),
          fiyat: ilanTuru === 'SATIS' ? parsedTutar : null,
          maksimumButce: ilanTuru === 'IHTIYAC' ? parsedTutar : null,
          urunDurumu: ilanTuru === 'SATIS' ? urunDurumu : null,
          fotoUrl,
          sehir: sehir || null,
        });
        await queryClient.invalidateQueries({ queryKey: ['listings'] });
        navigate(`/ilan/${res.ilanId}`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'İlan kaydedilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 space-y-5">
      <Link
        to={isEdit ? `/ilan/${ilanId}` : '/'}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Geri Dön
      </Link>

      <Card className="p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-xl font-bold">
            {isEdit ? 'İlanı Düzenle' : 'Yeni İlan Oluştur'}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Satmak istediğin ürünü veya kampüste aradığın bir ihtiyacı paylaş.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEdit && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIlanTuru('SATIS')}
                className={`rounded-xl border py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                  ilanTuru === 'SATIS'
                    ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--input)] text-[var(--muted)]'
                }`}
              >
                Satış İlanı
              </button>
              <button
                type="button"
                onClick={() => setIlanTuru('IHTIYAC')}
                className={`rounded-xl border py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                  ilanTuru === 'IHTIYAC'
                    ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--input)] text-[var(--muted)]'
                }`}
              >
                İhtiyaç İlanı
              </button>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium">Kategori</label>
            <Select
              value={kategoriId}
              onChange={(e) => setKategoriId(e.target.value)}
              required
            >
              {categoriesQuery.data?.map((k) => (
                <option key={k.kategoriId} value={k.kategoriId}>
                  {k.kategoriAdi}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Şehir</label>
            <SearchableSelect
              options={cityOptions}
              value={sehir}
              onChange={setSehir}
              placeholder="Şehir seç (ör. Burdur, İstanbul, Ankara)..."
              searchPlaceholder="Şehir adı yaz..."
              emptyText="Şehir bulunamadı."
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">İlan Başlığı</label>
            <Input
              value={baslik}
              onChange={(e) => setBaslik(e.target.value)}
              placeholder="Örn: Algoritma ve Veri Yapıları Ders Kitabı"
              maxLength={150}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium">
                {ilanTuru === 'SATIS' ? 'Fiyat (₺)' : 'Maksimum Bütçe (₺)'}
              </label>
              <Input
                type="number"
                step="0.01"
                min="1"
                value={tutar}
                onChange={(e) => setTutar(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>

            {ilanTuru === 'SATIS' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium">Ürün Durumu</label>
                <Select
                  value={urunDurumu}
                  onChange={(e) => setUrunDurumu(e.target.value)}
                >
                  <option value="Sifir">Sıfır</option>
                  <option value="YeniGibi">Yeni Gibi</option>
                  <option value="Iyi">İyi</option>
                  <option value="Orta">Orta</option>
                </Select>
              </div>
            )}
          </div>

          {isEdit && (
            <div>
              <label className="mb-1.5 block text-xs font-medium">İlan Durumu</label>
              <Select
                value={ilanDurumu}
                onChange={(e) => setIlanDurumu(e.target.value)}
              >
                <option value="Aktif">Aktif</option>
                <option value="Pasif">Pasif</option>
                <option value="Satildi">Satıldı</option>
                {user?.rol === 'Yonetici' && <option value="Kaldirildi">Kaldırıldı</option>}
              </Select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium">Açıklama</label>
            <Textarea
              rows={4}
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              placeholder="Ürünün durumu, teslim noktası (ör. kampüs kütüphanesi / merkezi yemekhane) veya detaylarını yaz..."
              maxLength={2000}
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Ürün Fotoğrafı (JPG, PNG, WebP, GIF — en fazla 5 MB)
            </label>
            <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--input)] p-5 text-center cursor-pointer hover:border-[var(--primary)]/60">
              <Upload className="h-6 w-6 text-[var(--primary)]" />
              <span className="text-xs font-medium">
                {uploading ? 'Yükleniyor...' : 'Fotoğraf seçmek için tıkla'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
            </label>

            {uploading && (
              <div className="mt-2 flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-xs">
                <span className="text-[var(--muted)]">Görsel yükleniyor...</span>
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-[var(--danger)] hover:bg-[var(--danger-bg)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Yüklemeyi İptal Et
                </button>
              </div>
            )}

            {fotoUrl && (
              <div className="mt-3 flex items-center gap-3">
                <img
                  src={fotoUrl}
                  alt="Önizleme"
                  className="h-20 w-24 rounded-xl border border-[var(--border)] object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--danger)] hover:opacity-90 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Görseli Kaldır
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Link to={isEdit ? `/ilan/${ilanId}` : '/'}>
              <Button type="button" variant="outline">
                İptal
              </Button>
            </Link>
            <Button type="submit" disabled={submitting || uploading}>
              {submitting
                ? 'Kaydediliyor...'
                : isEdit
                ? 'Değişiklikleri Kaydet'
                : 'İlanı Yayınla'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
