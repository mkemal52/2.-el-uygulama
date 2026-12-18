import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Edit3,
  Eye,
  Heart,
  ImageOff,
  MessageSquare,
  Tag,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  favoritesApi,
  formatTRY,
  formatTurkishDate,
  listingsApi,
  urunDurumuLabel,
  ApiError,
} from '../lib/api';
import { Badge, Button, Card, Skeleton } from '../components/ui';

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const ilanId = Number(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedFotoUrl, setSelectedFotoUrl] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ['listing', ilanId],
    queryFn: () => listingsApi.get(ilanId),
    enabled: Number.isFinite(ilanId) && ilanId > 0,
  });

  const favoriteMutation = useMutation({
    mutationFn: () => favoritesApi.toggle(ilanId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listing', ilanId] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => listingsApi.remove(ilanId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      navigate('/');
    },
    onError: (err) => {
      setDeleteError(
        err instanceof ApiError ? err.message : 'İlan kaldırılırken bir hata oluştu.'
      );
    },
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        <Skeleton className="h-8 w-36" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="aspect-[4/3] w-full" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Card className="p-8 text-center space-y-4">
          <p className="text-lg font-semibold">İlan bulunamadı</p>
          <p className="text-sm text-[var(--muted)]">
            Bu ilan kaldırılmış olabilir veya erişim izniniz bulunmuyor.
          </p>
          <Link to="/">
            <Button variant="outline">Vitrine Dön</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const ilan = detailQuery.data;
  const tutar = ilan.ilanTuru === 'SATIS' ? ilan.fiyat : ilan.maksimumButce;
  const activeImage =
    selectedFotoUrl ?? ilan.fotograflar[0]?.url ?? ilan.kapakFotoUrl ?? null;

  const isOwner = user && (user.kullaniciId === ilan.kullaniciId || user.rol === 'Yonetici');

  const handleFavorite = () => {
    if (!user) {
      navigate('/giris');
      return;
    }
    favoriteMutation.mutate();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Vitrine Dön
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <Card className="overflow-hidden">
            <div className="aspect-[4/3] w-full bg-[var(--surface-alt)]">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={ilan.baslik}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[var(--muted)]">
                  <ImageOff className="h-12 w-12 opacity-60" />
                  <span className="text-sm">Görsel eklenmemiş</span>
                </div>
              )}
            </div>
          </Card>

          {ilan.fotograflar.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {ilan.fotograflar.map((foto) => (
                <button
                  key={foto.fotoId}
                  type="button"
                  onClick={() => setSelectedFotoUrl(foto.url)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 cursor-pointer ${
                    activeImage === foto.url
                      ? 'border-[var(--primary)]'
                      : 'border-[var(--border)]'
                  }`}
                >
                  <img src={foto.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Badge variant={ilan.ilanTuru === 'SATIS' ? 'primary' : 'warning'}>
                  {ilan.ilanTuru === 'SATIS' ? 'Satış İlanı' : 'İhtiyaç İlanı'}
                </Badge>
                {ilan.urunDurumu && (
                  <Badge>{urunDurumuLabel(ilan.urunDurumu)}</Badge>
                )}
                <Badge variant="default">{ilan.ilanDurumu}</Badge>
              </div>

              <button
                type="button"
                onClick={handleFavorite}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                <Heart
                  className={`h-4 w-4 ${
                    ilan.favorideMi ? 'fill-[var(--danger)] text-[var(--danger)]' : ''
                  }`}
                />
                {ilan.favorideMi ? 'Favoride' : 'Favorile'}
              </button>
            </div>

            <div>
              <h1 className="text-xl font-bold leading-snug">{ilan.baslik}</h1>
              <p className="mt-2 text-2xl font-extrabold text-[var(--primary)]">
                {formatTRY(tutar)}
                {ilan.ilanTuru === 'IHTIYAC' && (
                  <span className="ml-2 text-xs font-normal text-[var(--muted)]">
                    (Maksimum bütçe)
                  </span>
                )}
              </p>
            </div>

            <div className="space-y-1.5 border-y border-[var(--border)] py-3 text-xs text-[var(--muted)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  Kategori
                </span>
                <span className="font-medium text-[var(--text)]">{ilan.kategoriAdi}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Yayın Tarihi
                </span>
                <span className="font-medium text-[var(--text)]">
                  {formatTurkishDate(ilan.olusturmaTarihi)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  Görüntülenme
                </span>
                <span className="font-medium text-[var(--text)]">{ilan.goruntulenmeSayisi}</span>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Açıklama
              </h2>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[var(--text)]/90">
                {ilan.aciklama}
              </p>
            </div>

            {isOwner ? (
              <div className="flex gap-2 pt-2">
                <Link to={`/ilan/${ilan.ilanId}/duzenle`} className="flex-1">
                  <Button variant="secondary" className="w-full">
                    <Edit3 className="h-4 w-4" />
                    Düzenle
                  </Button>
                </Link>
                <Button
                  variant="danger"
                  onClick={() => setConfirmOpen(true)}
                  className="flex-1"
                >
                  <Trash2 className="h-4 w-4" />
                  İlanı Kaldır
                </Button>
              </div>
            ) : (
              <div className="space-y-2 pt-2">
                <div className="grid grid-cols-2 gap-2">
                  <Button disabled variant="primary" title="M3 sürümünde aktif olacak">
                    Teklif Ver
                  </Button>
                  <Button disabled variant="outline" title="M3 sürümünde aktif olacak">
                    <MessageSquare className="h-4 w-4" />
                    Satıcıya Mesaj
                  </Button>
                </div>
                <p className="text-center text-[11px] text-[var(--muted)]">
                  Teklif verme, sipariş ve mesajlaşma özellikleri M3 sürümünde aktif olacaktır.
                </p>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--primary)]/15 text-[var(--primary)]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">{ilan.saticiAdSoyad}</p>
                <p className="text-xs text-[var(--muted)]">{ilan.saticiBolum}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold">İlanı kaldırmak istiyor musunuz?</h3>
            <p className="text-sm text-[var(--muted)]">
              Bu işlem ilanı vitrinden kaldıracaktır.
            </p>
            {deleteError && (
              <p className="text-xs text-[var(--danger)]">{deleteError}</p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                Vazgeç
              </Button>
              <Button
                variant="danger"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
              >
                {deleteMutation.isPending ? 'Kaldırılıyor...' : 'Evet, Kaldır'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
