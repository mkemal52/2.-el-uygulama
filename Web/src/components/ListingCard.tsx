import { Link, useNavigate } from 'react-router-dom';
import { Heart, ImageOff } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import {
  favoritesApi,
  formatTRY,
  urunDurumuLabel,
  type IlanOzetDto,
} from '../lib/api';
import { Badge, Card } from './ui';

export function ListingCard({ ilan }: { ilan: IlanOzetDto }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const toggleMutation = useMutation({
    mutationFn: () => favoritesApi.toggle(ilan.ilanId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/giris');
      return;
    }
    toggleMutation.mutate();
  };

  const tutar = ilan.ilanTuru === 'SATIS' ? ilan.fiyat : ilan.maksimumButce;

  return (
    <Link to={`/ilan/${ilan.ilanId}`} className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:shadow-md">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-alt)]">
          {ilan.kapakFotoUrl ? (
            <img
              src={ilan.kapakFotoUrl}
              alt={ilan.baslik}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--muted)]">
              <ImageOff className="h-8 w-8 opacity-60" />
              <span className="text-xs">Görsel yok</span>
            </div>
          )}

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge variant={ilan.ilanTuru === 'SATIS' ? 'primary' : 'warning'}>
              {ilan.ilanTuru === 'SATIS' ? 'Satış' : 'İhtiyaç'}
            </Badge>
            {ilan.urunDurumu && (
              <Badge variant="default" className="bg-[var(--surface)]/85 backdrop-blur-sm">
                {urunDurumuLabel(ilan.urunDurumu)}
              </Badge>
            )}
          </div>

          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-label={ilan.favorideMi ? 'Favorilerden çıkar' : 'Favorilere ekle'}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--text)] backdrop-blur-sm transition-transform hover:scale-110 cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${
                ilan.favorideMi ? 'fill-[var(--danger)] text-[var(--danger)]' : ''
              }`}
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <span className="text-xs font-medium text-[var(--primary)]">
            {ilan.kategoriAdi}
          </span>
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-[var(--text)]">
            {ilan.baslik}
          </h3>

          <div className="mt-auto pt-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-lg font-bold tracking-tight text-[var(--text)]">
                {formatTRY(tutar)}
              </span>
              {ilan.ilanTuru === 'IHTIYAC' && (
                <span className="text-[11px] text-[var(--muted)]">Maks. Bütçe</span>
              )}
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-xs text-[var(--muted)]">
              <span className="truncate font-medium text-[var(--text)]/80">
                {ilan.saticiAdSoyad}
              </span>
              <span className="ml-2 max-w-[130px] truncate">{ilan.saticiBolum}</span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
