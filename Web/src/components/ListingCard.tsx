import { Link, useNavigate } from 'react-router-dom';
import { Heart, ImageOff } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { formatTRY, favoritesApi, urunDurumuLabel, type IlanOzetDto } from '../lib/api';
import { Card } from './ui';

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
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm shadow-sm ${
                ilan.ilanTuru === 'SATIS'
                  ? 'bg-white/90 text-[var(--primary)] border-white/80'
                  : 'bg-amber-900/80 text-amber-100 border-amber-200/25'
              }`}
            >
              {ilan.ilanTuru === 'SATIS' ? 'Satış' : 'İhtiyaç'}
            </span>
            {ilan.urunDurumu && (
              <span className="inline-flex items-center rounded-full border border-white/20 bg-slate-900/75 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                {urunDurumuLabel(ilan.urunDurumu)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-label={ilan.favorideMi ? 'Favorilerden çıkar' : 'Favorilere ekle'}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-slate-900/55 text-white backdrop-blur-sm transition-all hover:scale-110 hover:bg-slate-900/80 cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${
                ilan.favorideMi ? 'fill-[var(--danger)] text-[var(--danger)]' : ''
              }`}
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="shrink-0 font-medium text-[var(--primary)]">
              {ilan.kategoriAdi}
            </span>
            {ilan.saticiUniversite && (
              <span className="truncate text-[11px] text-[var(--muted)]">
                {ilan.saticiUniversite}
              </span>
            )}
          </div>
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
