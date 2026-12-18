import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Heart } from 'lucide-react';
import {
  favoritesApi,
  formatTurkishDateTime,
  notificationsApi,
} from '../lib/api';
import { ListingCard } from '../components/ListingCard';
import { Badge, Button, Card, Skeleton } from '../components/ui';

export function FavoritesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'bildirimler' ? 'bildirimler' : 'favoriler';
  const queryClient = useQueryClient();

  const favQuery = useQuery({
    queryKey: ['favorites'],
    queryFn: favoritesApi.list,
  });

  const notifQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
  });

  const markReadMutation = useMutation({
    mutationFn: (id?: number) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadCount = notifQuery.data?.filter((n) => !n.okunduMu).length ?? 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${
              activeTab === 'favoriler'
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
            }`}
          >
            <Heart className="h-3.5 w-3.5" />
            Favori İlanlarım ({favQuery.data?.length ?? 0})
          </button>

          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'bildirimler' })}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${
              activeTab === 'bildirimler'
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            Bildirimler {unreadCount > 0 ? `(${unreadCount} yeni)` : ''}
          </button>
        </div>

        {activeTab === 'bildirimler' && unreadCount > 0 && (
          <Button
            variant="secondary"
            size="sm"
            disabled={markReadMutation.isPending}
            onClick={() => markReadMutation.mutate(undefined)}
          >
            <CheckCheck className="h-4 w-4" />
            Tümünü Okundu İşaretle
          </Button>
        )}
      </div>

      {activeTab === 'favoriler' ? (
        favQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} className="p-4 space-y-3">
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-5 w-1/2" />
              </Card>
            ))}
          </div>
        ) : favQuery.data && favQuery.data.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {favQuery.data.map((ilan) => (
              <ListingCard key={ilan.ilanId} ilan={ilan} />
            ))}
          </div>
        ) : (
          <Card className="p-12 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--muted)]">
              <Heart className="h-6 w-6" />
            </div>
            <p className="text-base font-semibold">Henüz favori ilanın yok</p>
            <p className="text-sm text-[var(--muted)]">
              Beğendiğin ilanlardaki kalp simgesine tıklayarak buradan takip edebilirsin.
            </p>
            <div className="pt-2">
              <Link to="/">
                <Button>Vitrine Göz At</Button>
              </Link>
            </div>
          </Card>
        )
      ) : notifQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : notifQuery.data && notifQuery.data.length > 0 ? (
        <div className="space-y-3">
          {notifQuery.data.map((b) => (
            <Card
              key={b.bildirimId}
              onClick={() => {
                if (!b.okunduMu) markReadMutation.mutate(b.bildirimId);
              }}
              className={`p-4 transition-colors ${
                !b.okunduMu
                  ? 'border-[var(--primary)]/50 bg-[var(--primary-soft)]/30 cursor-pointer'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={!b.okunduMu ? 'primary' : 'default'}>
                      {b.bildirimTuru}
                    </Badge>
                    <h3 className="text-sm font-bold">{b.baslik}</h3>
                    {!b.okunduMu && (
                      <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
                    )}
                  </div>
                  <p className="text-sm text-[var(--text)]/90">{b.mesaj}</p>
                </div>
                <span className="text-[11px] text-[var(--muted)]">
                  {formatTurkishDateTime(b.olusturmaTarihi)}
                </span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-10 text-center text-sm text-[var(--muted)]">
          Henüz bildirimin bulunmuyor.
        </Card>
      )}
    </div>
  );
}
