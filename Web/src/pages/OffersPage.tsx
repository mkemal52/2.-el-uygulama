import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, Handshake, RefreshCw, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  formatTRY,
  formatTurkishDateTime,
  matchesApi,
  offersApi,
  type TeklifDto,
} from '../lib/api';
import { Badge, Button, Card, Input, Skeleton, Textarea } from '../components/ui';

export function OffersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState<'teklifler' | 'eslesmeler'>(() =>
    searchParams.get('sekme') === 'eslesmeler' ? 'eslesmeler' : 'teklifler'
  );

  useEffect(() => {
    const sekme = searchParams.get('sekme');
    if (sekme === 'eslesmeler') setTab('eslesmeler');
    else if (sekme === 'teklifler') setTab('teklifler');
  }, [searchParams]);
  const [counterOffer, setCounterOffer] = useState<TeklifDto | null>(null);
  const [yeniTutar, setYeniTutar] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const offersQuery = useQuery({
    queryKey: ['offers'],
    queryFn: offersApi.list,
    enabled: Boolean(user),
  });

  const matchesQuery = useQuery({
    queryKey: ['matches'],
    queryFn: matchesApi.list,
    enabled: Boolean(user),
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, kabulEt }: { id: number; kabulEt: boolean }) =>
      offersApi.respond(id, kabulEt),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'İşlem başarısız.',
      });
    },
  });

  const counterMutation = useMutation({
    mutationFn: ({ id, tutar, not }: { id: number; tutar: number; not?: string }) =>
      offersApi.counter(id, tutar, not),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      setCounterOffer(null);
      setYeniTutar('');
      setAciklama('');
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Karşı teklif gönderilemedi.',
      });
    },
  });

  const handleCounterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!counterOffer) return;
    const tutar = Number(yeniTutar);
    if (!Number.isFinite(tutar) || tutar <= 0) return;
    counterMutation.mutate({ id: counterOffer.teklifId, tutar, not: aciklama.trim() });
  };

  const durumVariant = (durum: string) => {
    switch (durum) {
      case 'KabulEdildi':
        return 'success' as const;
      case 'Reddedildi':
      case 'IptalEdildi':
        return 'danger' as const;
      default:
        return 'warning' as const;
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('teklifler')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'teklifler'
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
            }`}
          >
            <Handshake className="h-3.5 w-3.5" />
            Tekliflerim ({offersQuery.data?.length ?? 0})
          </button>

          <button
            type="button"
            onClick={() => setTab('eslesmeler')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'eslesmeler'
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Akıllı Eşleşmeler ({matchesQuery.data?.length ?? 0})
          </button>
        </div>
      </div>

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

      {tab === 'teklifler' ? (
        offersQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : offersQuery.data && offersQuery.data.length > 0 ? (
          <div className="space-y-3">
            {offersQuery.data.map((t) => {
              const sonVerenId = t.sonTeklifVerenId ?? t.teklifVerenId;
              const siraBende = t.durum === 'Beklemede' && user?.kullaniciId !== sonVerenId;
              const alinanTeklif = user?.kullaniciId === t.ilanSahibiId;

              return (
                <Card key={t.teklifId} className="p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={durumVariant(t.durum)}>{t.durum}</Badge>
                        <Badge variant={alinanTeklif ? 'primary' : 'default'}>
                          {alinanTeklif ? 'Gelen Teklif' : 'Gönderdiğin Teklif'}
                        </Badge>
                        {t.karsiTeklifSayisi > 0 && (
                          <Badge variant="secondary">
                            {t.karsiTeklifSayisi}. Karşı Teklif
                          </Badge>
                        )}
                        {t.durum === 'Beklemede' && (
                          <Badge variant={siraBende ? 'success' : 'default'}>
                            {siraBende ? 'Sıra Sende' : 'Karşı Taraf Bekleniyor'}
                          </Badge>
                        )}
                      </div>

                      <Link
                        to={`/ilan/${t.ilanId}`}
                        className="block text-base font-bold hover:text-[var(--primary)]"
                      >
                        {t.ilanBaslik}
                      </Link>

                      <p className="text-xs text-[var(--muted)]">
                        İlan Sahibi: <strong className="text-[var(--text)]">{t.ilanSahibiAdSoyad}</strong>
                        {' • '}
                        Teklif Veren: <strong className="text-[var(--text)]">{t.teklifVerenAdSoyad}</strong>
                        {t.teslimNoktasi ? ` • Teslim: ${t.teslimNoktasi}` : ''}
                      </p>

                      {t.aciklama && (
                        <p className="text-sm text-[var(--text)]/90">“{t.aciklama}”</p>
                      )}

                      <p className="text-[11px] text-[var(--muted)]">
                        {formatTurkishDateTime(t.olusturmaTarihi)}
                      </p>
                    </div>

                    <div className="flex flex-col items-start gap-2.5 md:items-end">
                      <span className="text-xl font-extrabold text-[var(--primary)]">
                        {formatTRY(t.teklifTutari)}
                      </span>

                      {siraBende && (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={respondMutation.isPending}
                            onClick={() =>
                              respondMutation.mutate({ id: t.teklifId, kabulEt: true })
                            }
                          >
                            <Check className="h-3.5 w-3.5" />
                            Kabul Et
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setCounterOffer(t);
                              setYeniTutar(String(t.teklifTutari));
                              setAciklama('');
                            }}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Karşı Teklif
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={respondMutation.isPending}
                            onClick={() =>
                              respondMutation.mutate({ id: t.teklifId, kabulEt: false })
                            }
                          >
                            <X className="h-3.5 w-3.5" />
                            Reddet
                          </Button>
                        </div>
                      )}

                      {t.olusturulanSiparisId && (
                        <Link to="/siparisler">
                          <Button size="sm" variant="outline">
                            Siparişe Git (#{t.olusturulanSiparisId})
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-10 text-center space-y-2">
            <p className="text-base font-semibold">Henüz teklif kaydın yok</p>
            <p className="text-sm text-[var(--muted)]">
              İlan detayından fiyat teklifi gönderebilir veya kendi ilanlarına gelen teklifleri burada yönetebilirsin.
            </p>
          </Card>
        )
      ) : matchesQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : matchesQuery.data && matchesQuery.data.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {matchesQuery.data.map((m) => (
            <Card key={`${m.ihtiyacIlanId}-${m.satisIlanId}`} className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary">{m.kategoriAdi}</Badge>
                <Badge variant="success">
                  Bütçeden {formatTRY(m.maksimumButce - m.satisFiyat)} Tasarruf
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                <Link
                  to={`/ilan/${m.ihtiyacIlanId}`}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 hover:border-[var(--primary)]/50"
                >
                  <span className="text-[10px] font-semibold uppercase text-[var(--warning)]">
                    İhtiyaç ({m.arayanAdSoyad})
                  </span>
                  <p className="mt-0.5 line-clamp-1 text-sm font-bold">{m.ihtiyacBaslik}</p>
                  <p className="text-xs text-[var(--muted)]">
                    Maks. {formatTRY(m.maksimumButce)}
                  </p>
                </Link>

                <ArrowRight className="mx-auto h-4 w-4 text-[var(--primary)] hidden sm:block" />

                <Link
                  to={`/ilan/${m.satisIlanId}`}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 hover:border-[var(--primary)]/50"
                >
                  <span className="text-[10px] font-semibold uppercase text-[var(--primary)]">
                    Satış ({m.saticiAdSoyad})
                  </span>
                  <p className="mt-0.5 line-clamp-1 text-sm font-bold">{m.satisBaslik}</p>
                  <p className="text-xs font-semibold text-[var(--success)]">
                    {formatTRY(m.satisFiyat)}
                  </p>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-10 text-center text-sm text-[var(--muted)]">
          Şu an ilanlarınla eşleşen bir satış/ihtiyaç fırsatı bulunmuyor.
        </Card>
      )}

      {counterOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold">Karşı Teklif Gönder</h3>
            <p className="text-xs text-[var(--muted)]">
              İlan: <strong>{counterOffer.ilanBaslik}</strong> (Mevcut:{' '}
              {formatTRY(counterOffer.teklifTutari)})
            </p>
            <form onSubmit={handleCounterSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Yeni Tutar (₺)</label>
                <Input
                  type="number"
                  step="0.01"
                  min="1"
                  value={yeniTutar}
                  onChange={(e) => setYeniTutar(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Not (İsteğe Bağlı)</label>
                <Textarea
                  rows={3}
                  value={aciklama}
                  onChange={(e) => setAciklama(e.target.value)}
                  placeholder="Kısa pazarlık mesajınız..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCounterOffer(null)}
                >
                  İptal
                </Button>
                <Button type="submit" disabled={counterMutation.isPending}>
                  {counterMutation.isPending ? 'Gönderiliyor...' : 'Karşı Teklif Gönder'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
