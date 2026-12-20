import { memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ImageOff, MapPin } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { formatTRY, favoritesApi, urunDurumuLabel, type IlanOzetDto } from '../lib/api';
import { Card } from './ui';

export const ListingCard = memo(function ListingCard({ ilan }: { ilan: IlanOzetDto }) {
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
      <Card className="flex h-full flex-col overflow-hidden transition-[transform,border-color,box-shadow] duration-200 active:scale-[0.985] hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:shadow-md">
        <div className="relative aspect-square sm:aspect-[4/3] w-full overflow-hidden bg-[var(--surface-alt)]">
          {ilan.kapakFotoUrl ? (
            <img
              src={ilan.kapakFotoUrl}
              alt={ilan.baslik}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[var(--muted)]">
              <ImageOff className="h-6 w-6 sm:h-8 sm:w-8 opacity-60" />
              <span className="text-[10px] sm:text-xs">Görsel yok</span>
            </div>
          )}

          {/* Üst-sol: Tür rozeti (Satış / İhtiyaç) */}
          <div className="absolute left-1.5 top-1.5 sm:left-2.5 sm:top-2.5">
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] sm:px-2.5 sm:text-xs font-semibold backdrop-blur-sm shadow-sm ${
                ilan.ilanTuru === 'SATIS'
                  ? 'bg-white/90 text-[var(--primary)] border-white/80'
                  : 'bg-amber-900/85 text-amber-100 border-amber-200/25'
              }`}
            >
              {ilan.ilanTuru === 'SATIS' ? 'Satış' : 'İhtiyaç'}
            </span>
          </div>

          {/* Alt-sol: Ürün durumu rozeti */}
          {ilan.urunDurumu && (
            <span className="absolute bottom-1.5 left-1.5 sm:bottom-2.5 sm:left-2.5 inline-flex items-center rounded-md border border-white/15 bg-slate-900/70 px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-[11px] font-medium text-white backdrop-blur-sm">
              {urunDurumuLabel(ilan.urunDurumu)}
            </span>
          )}

          {/* Üst-sağ: Başparmak dostu favori butonu */}
          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-label={ilan.favorideMi ? 'Favorilerden çıkar' : 'Favorilere ekle'}
            className="absolute right-1.5 top-1.5 sm:right-2.5 sm:top-2.5 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/25 bg-slate-900/55 text-white backdrop-blur-sm transition-transform hover:scale-110 hover:bg-slate-900/80 cursor-pointer"
          >
            <Heart
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                ilan.favorideMi ? 'fill-[var(--danger)] text-[var(--danger)]' : ''
              }`}
            />
          </button>
        </div>

        {/* İçerik (Dolap / Letgo / Vinted hiyerarşisi: Fiyat -> Başlık -> Kategori/Okul) */}
        <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
          <div className="flex items-baseline justify-between gap-1">
            <span className="text-sm sm:text-lg font-extrabold tracking-tight text-[var(--text)] leading-tight">
              {formatTRY(tutar)}
            </span>
            {ilan.ilanTuru === 'IHTIYAC' && (
              <span className="shrink-0 text-[10px] font-medium text-[var(--muted)]">
                Maks.
              </span>
            )}
          </div>

          <h3 className="mt-1 line-clamp-2 text-xs sm:text-sm font-medium sm:font-semibold leading-snug text-[var(--text)]/95">
            {ilan.baslik}
          </h3>

          <div className="mt-auto pt-2">
            <div className="flex items-center justify-between gap-1.5 border-t border-[var(--border)] pt-1.5 sm:pt-2 text-[10px] sm:text-xs text-[var(--muted)]">
              <span className="truncate font-medium text-[var(--primary)]">
                {ilan.kategoriAdi}
              </span>
              {ilan.saticiUniversite ? (
                <span className="hidden sm:inline truncate max-w-[125px]" title={ilan.saticiUniversite}>
                  {ilan.saticiUniversite}
                </span>
              ) : (
                <span className="hidden sm:inline truncate max-w-[110px]">
                  {ilan.saticiBolum}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] text-[var(--muted)] sm:hidden">
              <span className="truncate">{ilan.saticiBolum || ilan.saticiAdSoyad}</span>
              {ilan.sehir && (
                <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[var(--text)]/75">
                  <MapPin className="h-2.5 w-2.5 text-[var(--primary)]" />
                  {ilan.sehir}
                </span>
              )}
            </div>
            <div className="mt-1 hidden sm:flex items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
              <span className="truncate font-medium text-[var(--text)]/75">
                {ilan.saticiAdSoyad}
              </span>
              {ilan.sehir ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[var(--text)]/75">
                  <MapPin className="h-3 w-3 text-[var(--primary)]" />
                  {ilan.sehir}
                </span>
              ) : (
                <span className="truncate max-w-[115px]">{ilan.saticiBolum}</span>
              )}
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
});
