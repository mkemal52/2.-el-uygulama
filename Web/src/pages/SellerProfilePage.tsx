import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Award, MessageSquare, Package, Star, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatTRY, formatTurkishDate, sellersApi } from '../lib/api';
import { ListingCard } from '../components/ListingCard';
import { Button, Card, Skeleton } from '../components/ui';

export function SellerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const saticiId = Number(id);
  const { user } = useAuth();
  const [tab, setTab] = useState<'ilanlar' | 'degerlendirmeler'>('ilanlar');

  const handleBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === 'number' && idx > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const sellerQuery = useQuery({
    queryKey: ['sellers', saticiId],
    queryFn: () => sellersApi.get(saticiId),
    enabled: Number.isFinite(saticiId) && saticiId > 0,
  });

  const listingsQuery = useQuery({
    queryKey: ['sellers', saticiId, 'listings'],
    queryFn: () => sellersApi.listings(saticiId),
    enabled: Number.isFinite(saticiId) && saticiId > 0,
  });

  const reviewsQuery = useQuery({
    queryKey: ['sellers', saticiId, 'reviews'],
    queryFn: () => sellersApi.reviews(saticiId),
    enabled: Number.isFinite(saticiId) && saticiId > 0,
  });

  if (sellerQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 space-y-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (sellerQuery.isError || !sellerQuery.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Card className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Satıcı profili bulunamadı.</p>
          <Link to="/siralama">
            <Button variant="outline">Satıcı Sıralamasına Dön</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const s = sellerQuery.data;
  const isMe = user?.kullaniciId === s.kullaniciId;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <button
        type="button"
        onClick={handleBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Geri Dön
      </button>

      <Card className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--primary)]/15 text-[var(--primary)]">
              {s.profilFotoUrl ? (
                <img src={s.profilFotoUrl} alt={s.adSoyad} className="h-full w-full object-cover" />
              ) : (
                <User className="h-8 w-8" />
              )}
            </div>
            <div>
              <h1 className="text-xl font-bold">{s.adSoyad}</h1>
              <p className="text-sm text-[var(--muted)]">{s.bolum}</p>
              <p className="text-xs text-[var(--muted)]">
                {s.universite} • Üyelik: {formatTurkishDate(s.kayitTarihi)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-base font-bold text-[var(--success)]">
                <Award className="h-4 w-4" />
                {s.tamamlananSatisSayisi}
              </div>
              <p className="text-[11px] text-[var(--muted)]">Satış</p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-base font-bold text-[var(--warning)]">
                <Star className="h-4 w-4 fill-current" />
                {s.ortalamaPuan.toFixed(1)}
              </div>
              <p className="text-[11px] text-[var(--muted)]">
                {s.degerlendirmeSayisi} Puan
              </p>
            </div>

            {!isMe && (
              <Link to={`/mesajlar?kisi=${s.kullaniciId}`}>
                <Button>
                  <MessageSquare className="h-4 w-4" />
                  Mesaj Gönder
                </Button>
              </Link>
            )}
          </div>
        </div>
      </Card>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('ilanlar')}
          className={`rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${
            tab === 'ilanlar'
              ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
          }`}
        >
          Aktif İlanlar ({listingsQuery.data?.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setTab('degerlendirmeler')}
          className={`rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${
            tab === 'degerlendirmeler'
              ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
          }`}
        >
          Değerlendirmeler ({reviewsQuery.data?.length ?? 0})
        </button>
      </div>

      {tab === 'ilanlar' ? (
        listingsQuery.data && listingsQuery.data.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {listingsQuery.data.map((ilan) => (
              <ListingCard key={ilan.ilanId} ilan={ilan} />
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">
            Satıcının aktif ilanı bulunmuyor.
          </Card>
        )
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
          Henüz değerlendirme yapılmamış.
        </Card>
      )}
    </div>
  );
}
