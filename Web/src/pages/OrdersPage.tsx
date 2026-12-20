import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, MapPin, PackageCheck, Star, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  formatTRY,
  formatTurkishDate,
  ordersApi,
  type SiparisDto,
} from '../lib/api';
import { Badge, Button, Card, Skeleton, Textarea } from '../components/ui';

export function OrdersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [reviewOrder, setReviewOrder] = useState<SiparisDto | null>(null);
  const [puan, setPuan] = useState<number>(5);
  const [yorum, setYorum] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: ordersApi.list,
    enabled: Boolean(user),
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => ordersApi.approve(id),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Onay işlemi başarısız.',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, yeniDurum }: { id: number; yeniDurum: 'Tamamlandi' | 'IptalEdildi' }) =>
      ordersApi.updateStatus(id, yeniDurum),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['sellers'] });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Durum güncellenemedi.',
      });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, score, comment }: { id: number; score: number; comment: string }) =>
      ordersApi.review(id, score, comment),
    onSuccess: (res) => {
      setFeedback({ type: 'ok', text: res.mesaj });
      setReviewOrder(null);
      setPuan(5);
      setYorum('');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['sellers'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Değerlendirme kaydedilemedi.',
      });
    },
  });

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    reviewMutation.mutate({
      id: reviewOrder.siparisId,
      score: puan,
      comment: yorum.trim(),
    });
  };

  const durumBadge = (durum: string) => {
    switch (durum) {
      case 'Tamamlandi':
        return 'success' as const;
      case 'Onaylandi':
        return 'primary' as const;
      case 'IptalEdildi':
        return 'danger' as const;
      default:
        return 'warning' as const;
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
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

      {ordersQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : ordersQuery.data && ordersQuery.data.length > 0 ? (
        <div className="space-y-4">
          {ordersQuery.data.map((s) => {
            const aliciMi = user?.kullaniciId === s.aliciId;
            const kendiOnayiVarMi = aliciMi ? s.aliciOnayladiMi : s.saticiOnayladiMi;
            const onayBekliyor = s.durum === 'Beklemede' && !kendiOnayiVarMi;

            return (
              <Card key={s.siparisId} className="p-5 space-y-3">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={durumBadge(s.durum)}>{s.durum}</Badge>
                      <Badge variant={aliciMi ? 'primary' : 'secondary'}>
                        {aliciMi ? 'Alıcı Sensin' : 'Satıcı Sensin'}
                      </Badge>
                      {s.otomatikOnaylandiMi && (
                        <Badge variant="default">15 Gün Otomatik Onay</Badge>
                      )}
                    </div>

                    <Link
                      to={`/ilan/${s.ilanId}`}
                      className="block text-base font-bold hover:text-[var(--primary)]"
                    >
                      {s.ilanBaslik}
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                      <span>
                        Alıcı: <strong className="text-[var(--text)]">{s.aliciAdSoyad}</strong>
                      </span>
                      <span>
                        Satıcı: <strong className="text-[var(--text)]">{s.saticiAdSoyad}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {s.teslimNoktasi}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          s.aliciOnayladiMi ? 'text-[var(--success)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Alıcı Onayı: {s.aliciOnayladiMi ? 'Verildi' : 'Bekleniyor'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          s.saticiOnayladiMi ? 'text-[var(--success)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Satıcı Onayı: {s.saticiOnayladiMi ? 'Verildi' : 'Bekleniyor'}
                      </span>
                      {s.durum === 'Beklemede' && s.onaySonTarihi && (
                        <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                          <Clock className="h-3.5 w-3.5" />
                          Oto-Onay: {formatTurkishDate(s.onaySonTarihi)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-2.5 md:items-end">
                    <span className="text-xl font-extrabold text-[var(--primary)]">
                      {formatTRY(s.anlasilanTutar)}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {onayBekliyor && (
                        <Button
                          size="sm"
                          disabled={approveMutation.isPending}
                          onClick={() => approveMutation.mutate(s.siparisId)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {aliciMi ? 'Siparişi Onayla' : 'Satışı Onayla'}
                        </Button>
                      )}

                      {s.durum === 'Onaylandi' && aliciMi && (
                        <Button
                          size="sm"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              id: s.siparisId,
                              yeniDurum: 'Tamamlandi',
                            })
                          }
                        >
                          <PackageCheck className="h-3.5 w-3.5" />
                          Teslim Aldım (Tamamla)
                        </Button>
                      )}

                      {s.durum === 'Onaylandi' && !aliciMi && (
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-xs text-[var(--muted)]">
                          <Clock className="h-3.5 w-3.5" />
                          Alıcının teslim onayı bekleniyor
                        </span>
                      )}

                      {(s.durum === 'Beklemede' || s.durum === 'Onaylandi') && (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              id: s.siparisId,
                              yeniDurum: 'IptalEdildi',
                            })
                          }
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          İptal Et
                        </Button>
                      )}

                      {s.durum === 'Tamamlandi' && aliciMi && !s.degerlendirildiMi && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setReviewOrder(s);
                            setPuan(5);
                            setYorum('');
                          }}
                        >
                          <Star className="h-3.5 w-3.5 text-[var(--warning)]" />
                          Satıcıyı Puanla
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-10 text-center space-y-2">
          <p className="text-base font-semibold">Henüz siparişin bulunmuyor</p>
          <p className="text-sm text-[var(--muted)]">
            Beğendiğin bir ilanda “Hemen Satın Al” diyerek elden teslim siparişi oluşturabilirsin.
          </p>
        </Card>
      )}

      {reviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold">Satıcıyı Değerlendir</h3>
            <p className="text-xs text-[var(--muted)]">
              Sipariş: <strong>{reviewOrder.ilanBaslik}</strong> ({reviewOrder.saticiAdSoyad})
            </p>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Puanın (1–5 Yıldız)</label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setPuan(star)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`h-7 w-7 transition-colors ${
                          star <= puan
                            ? 'fill-[var(--warning)] text-[var(--warning)]'
                            : 'text-[var(--muted)] opacity-40'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Yorumun (İsteğe Bağlı)</label>
                <Textarea
                  rows={3}
                  value={yorum}
                  onChange={(e) => setYorum(e.target.value)}
                  placeholder="Teslimat ve ürün hakkındaki görüşlerin..."
                  maxLength={600}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setReviewOrder(null)}>
                  Vazgeç
                </Button>
                <Button type="submit" disabled={reviewMutation.isPending}>
                  {reviewMutation.isPending ? 'Kaydediliyor...' : 'Puanı Gönder'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
