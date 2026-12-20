import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Edit3,
  Eye,
  Handshake,
  Heart,
  ImageOff,
  MapPin,
  MessageSquare,
  ShoppingBag,
  Tag,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  favoritesApi,
  formatTRY,
  formatTurkishDate,
  listingsApi,
  offersApi,
  ordersApi,
  urunDurumuLabel,
} from '../lib/api';
import { Badge, Button, Card, Input, Skeleton, Textarea } from '../components/ui';

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const ilanId = Number(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedFotoUrl, setSelectedFotoUrl] = useState<string | null>(null);
  const [sellerAvatarFailed, setSellerAvatarFailed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  const [teklifTutari, setTeklifTutari] = useState('');
  const [teklifAciklama, setTeklifAciklama] = useState('');
  const [teslimNoktasi, setTeslimNoktasi] = useState('Kampüs İçi Elden Teslim');

  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const detailQuery = useQuery({
    queryKey: ['listing', ilanId],
    queryFn: () => listingsApi.get(ilanId),
    enabled: Number.isFinite(ilanId) && ilanId > 0,
  });

  useEffect(() => {
    setSellerAvatarFailed(false);
    setSelectedFotoUrl(null);
  }, [ilanId, detailQuery.data?.saticiProfilFotoUrl]);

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
      setActionMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'İlan kaldırılırken bir hata oluştu.',
      });
    },
  });

  const offerMutation = useMutation({
    mutationFn: () =>
      offersApi.create({
        ilanId,
        teklifTutari: Number(teklifTutari),
        aciklama: teklifAciklama.trim() || null,
        teslimNoktasi: teslimNoktasi.trim() || null,
      }),
    onSuccess: (res) => {
      setOfferModalOpen(false);
      setTeklifTutari('');
      setTeklifAciklama('');
      setActionMsg({ type: 'ok', text: res.mesaj });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
    },
    onError: (err) => {
      setActionMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Teklif gönderilemedi.',
      });
    },
  });

  const orderMutation = useMutation({
    mutationFn: () => ordersApi.create(ilanId, teslimNoktasi.trim()),
    onSuccess: (res) => {
      setOrderModalOpen(false);
      setActionMsg({ type: 'ok', text: res.mesaj });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) => {
      setActionMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Sipariş oluşturulamadı.',
      });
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
  const validSelectedFotoUrl =
    selectedFotoUrl && ilan.fotograflar.some((f) => f.url === selectedFotoUrl)
      ? selectedFotoUrl
      : null;
  const activeImage =
    validSelectedFotoUrl ?? ilan.fotograflar[0]?.url ?? ilan.kapakFotoUrl ?? null;

  const isOwner = user && (user.kullaniciId === ilan.kullaniciId || user.rol === 'Yonetici');
  const isSelf = user?.kullaniciId === ilan.kullaniciId;

  const requireLogin = () => {
    if (!user) {
      navigate('/giris', { state: { from: `/ilan/${ilan.ilanId}` } });
      return false;
    }
    return true;
  };

  const handleOfferSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(Number(teklifTutari)) || Number(teklifTutari) <= 0) return;
    offerMutation.mutate();
  };

  const handleOrderSubmit = (e: FormEvent) => {
    e.preventDefault();
    orderMutation.mutate();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Vitrine Dön
      </Link>

      {actionMsg && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
            actionMsg.type === 'ok'
              ? 'border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success)]'
              : 'border-[var(--danger)]/30 bg-[var(--danger-bg)] text-[var(--danger)]'
          }`}
        >
          <span>{actionMsg.text}</span>
          {actionMsg.type === 'ok' && (
            <div className="flex gap-2">
              <Link to="/teklifler" className="underline font-semibold">
                Tekliflerim
              </Link>
              <Link to="/siparisler" className="underline font-semibold">
                Siparişlerim
              </Link>
            </div>
          )}
        </div>
      )}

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
                  <Badge variant="default">{urunDurumuLabel(ilan.urunDurumu)}</Badge>
                )}
                <Badge variant="default">{ilan.ilanDurumu}</Badge>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (requireLogin()) favoriteMutation.mutate();
                }}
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
              {ilan.sehir && (
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    Şehir
                  </span>
                  <span className="font-medium text-[var(--text)]">{ilan.sehir}</span>
                </div>
              )}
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
              <div className="space-y-2 pt-2">
                <div className="flex gap-2">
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
                {!isSelf && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      navigate(`/mesajlar?kisi=${ilan.kullaniciId}&ilan=${ilan.ilanId}`);
                    }}
                  >
                    <MessageSquare className="h-4 w-4" />
                    Satıcıya Mesaj Gönder
                  </Button>
                )}
              </div>
            ) : (
              !isSelf &&
              ilan.ilanDurumu === 'Aktif' && (
                <div className="space-y-2 pt-2">
                  {ilan.ilanTuru === 'SATIS' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="primary"
                        onClick={() => {
                          if (requireLogin()) {
                            setTeklifTutari(tutar ? String(tutar) : '');
                            setOfferModalOpen(true);
                          }
                        }}
                      >
                        <Handshake className="h-4 w-4" />
                        Teklif Ver
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          if (requireLogin()) setOrderModalOpen(true);
                        }}
                      >
                        <ShoppingBag className="h-4 w-4" />
                        Satın Al
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="primary"
                      className="w-full"
                      onClick={() => {
                        if (requireLogin()) {
                          setTeklifTutari(tutar ? String(tutar) : '');
                          setOfferModalOpen(true);
                        }
                      }}
                    >
                      <Handshake className="h-4 w-4" />
                      Teklif Ver / Ürün Öner
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      if (requireLogin()) {
                        navigate(`/mesajlar?kisi=${ilan.kullaniciId}&ilan=${ilan.ilanId}`);
                      }
                    }}
                  >
                    <MessageSquare className="h-4 w-4" />
                    {ilan.ilanTuru === 'SATIS' ? 'Satıcıya Mesaj Gönder' : 'İlan Sahibine Mesaj Gönder'}
                  </Button>
                </div>
              )
            )}
          </Card>

          <Link to={`/satici/${ilan.kullaniciId}`} className="block">
            <Card className="p-5 transition-colors hover:border-[var(--primary)]/50">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {ilan.saticiProfilFotoUrl && !sellerAvatarFailed ? (
                    <img
                      src={ilan.saticiProfilFotoUrl}
                      alt={ilan.saticiAdSoyad}
                      onError={() => setSellerAvatarFailed(true)}
                      className="h-11 w-11 shrink-0 rounded-full border border-[var(--border)] object-cover bg-[var(--surface-alt)]"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/15 text-[var(--primary)]">
                      <User className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{ilan.saticiAdSoyad}</p>
                    <p className="truncate text-xs text-[var(--muted)]">{ilan.saticiBolum}</p>
                    {ilan.saticiUniversite && (
                      <p className="truncate text-[11px] text-[var(--muted)]">
                        {ilan.saticiUniversite}
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-medium text-[var(--primary)]">Profili Gör →</span>
              </div>
            </Card>
          </Link>
        </div>
      </div>

      {/* Teklif Ver Modal */}
      {offerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold">Teklif Gönder</h3>
            <p className="text-xs text-[var(--muted)]">{ilan.baslik}</p>
            <form onSubmit={handleOfferSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Teklif Tutarı (₺)</label>
                <Input
                  type="number"
                  step="0.01"
                  min="1"
                  value={teklifTutari}
                  onChange={(e) => setTeklifTutari(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Teslim Noktası</label>
                <Input
                  value={teslimNoktasi}
                  onChange={(e) => setTeslimNoktasi(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Not (İsteğe Bağlı)</label>
                <Textarea
                  rows={3}
                  value={teklifAciklama}
                  onChange={(e) => setTeklifAciklama(e.target.value)}
                  placeholder="Satıcıya notunuz..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOfferModalOpen(false)}>
                  Vazgeç
                </Button>
                <Button type="submit" disabled={offerMutation.isPending}>
                  {offerMutation.isPending ? 'Gönderiliyor...' : 'Teklifi Gönder'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Hemen Satın Al Modal */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold">Satın Alma Talebi Oluştur</h3>
            <p className="text-xs text-[var(--muted)]">
              <strong>{ilan.baslik}</strong> için <strong>{formatTRY(tutar)}</strong> tutarlı
              elden teslim sipariş talebi oluşturulacak.
            </p>
            <form onSubmit={handleOrderSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Kampüs Teslim Noktası</label>
                <Input
                  value={teslimNoktasi}
                  onChange={(e) => setTeslimNoktasi(e.target.value)}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOrderModalOpen(false)}>
                  Vazgeç
                </Button>
                <Button type="submit" disabled={orderMutation.isPending}>
                  {orderMutation.isPending ? 'Oluşturuluyor...' : 'Siparişi Onayla'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Silme Onay Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold">İlanı kaldırmak istiyor musunuz?</h3>
            <p className="text-sm text-[var(--muted)]">
              Bu işlem ilanı vitrinden kaldıracaktır.
            </p>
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
