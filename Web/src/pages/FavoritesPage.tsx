import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { favoritesApi } from '../lib/api';
import { ListingCard } from '../components/ListingCard';
import { Button, Card, Skeleton } from '../components/ui';

export function FavoritesPage() {
  const favQuery = useQuery({
    queryKey: ['favorites'],
    queryFn: favoritesApi.list,
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Favorilerim</h1>
          <p className="text-sm text-[var(--muted)]">
            Takip ettiğin kampüs ilanları burada toplanır.
          </p>
        </div>
      </div>

      {favQuery.isLoading ? (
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
      )}
    </div>
  );
}
