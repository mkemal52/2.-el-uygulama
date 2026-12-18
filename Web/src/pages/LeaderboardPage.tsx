import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, Star, Trophy } from 'lucide-react';
import { formatTRY, sellersApi } from '../lib/api';
import { Badge, Card, Skeleton } from '../components/ui';

export function LeaderboardPage() {
  const query = useQuery({
    queryKey: ['leaderboard'],
    queryFn: sellersApi.leaderboard,
  });

  const rankBadge = (index: number) => {
    if (index === 0) return 'bg-amber-400 text-slate-950';
    if (index === 1) return 'bg-slate-300 text-slate-950';
    if (index === 2) return 'bg-amber-700 text-white';
    return 'bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border)]';
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <Card className="p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--warning-bg)] text-[var(--warning)]">
            <Trophy className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold">En Çok Satış Yapan Öğrenciler</h1>
            <p className="text-xs text-[var(--muted)]">
              Tamamlanan sipariş sayısı, ortalama yıldız puanı ve toplam ciroya göre sıralanır.
            </p>
          </div>
        </div>
      </Card>

      {query.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : query.data && query.data.length > 0 ? (
        <div className="space-y-3">
          {query.data.map((satici, index) => (
            <Link key={satici.kullaniciId} to={`/satici/${satici.kullaniciId}`} className="block">
              <Card className="p-4 transition-all hover:border-[var(--primary)]/50 hover:-translate-y-0.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${rankBadge(index)}`}
                    >
                      #{index + 1}
                    </span>
                    <div>
                      <p className="font-bold text-[var(--text)] hover:text-[var(--primary)]">
                        {satici.adSoyad}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {satici.bolum} • {satici.universite}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                    <Badge variant="success">
                      <Award className="h-3.5 w-3.5" />
                      {satici.toplamSatisSayisi} Satış
                    </Badge>
                    <Badge variant="warning">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {satici.ortalamaPuan.toFixed(1)} ({satici.degerlendirmeSayisi})
                    </Badge>
                    <Badge variant="primary">{formatTRY(satici.toplamSatisCirosu)}</Badge>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card className="p-10 text-center text-sm text-[var(--muted)]">
          Henüz tamamlanmış satış kaydı bulunmuyor.
        </Card>
      )}
    </div>
  );
}
