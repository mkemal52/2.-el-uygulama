import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, Building2, Globe, MapPin, Star, Trophy, X } from 'lucide-react';
import { formatTRY, sellersApi, universitiesApi } from '../lib/api';
import { SearchableSelect, type SearchableOption } from '../components/SearchableSelect';
import { Badge, Card, Skeleton } from '../components/ui';

type FilterTab = 'tumu' | 'sehirler' | 'universiteler';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toLocaleUpperCase('tr-TR');
}

function SellerAvatar({ photoUrl, name }: { photoUrl: string | null; name: string }) {
  const [failed, setFailed] = useState(false);

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setFailed(true)}
        className="h-11 w-11 shrink-0 rounded-full border border-[var(--border)] object-cover bg-[var(--surface-alt)]"
      />
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--primary)]/20 bg-[var(--primary)]/15 text-xs font-extrabold text-[var(--primary)]">
      {getInitials(name)}
    </div>
  );
}

export function LeaderboardPage() {
  const [tab, setTab] = useState<FilterTab>('tumu');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState('');

  const leaderboardQuery = useQuery({
    queryKey: ['leaderboard'],
    queryFn: sellersApi.leaderboard,
  });

  const directoryQuery = useQuery({
    queryKey: ['universities', 'directory'],
    queryFn: universitiesApi.directory,
    staleTime: 10 * 60 * 1000,
  });

  const allSellers = leaderboardQuery.data ?? [];

  const cityCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of allSellers) {
      if (!s.sehir) continue;
      map.set(s.sehir, (map.get(s.sehir) ?? 0) + 1);
    }
    return map;
  }, [allSellers]);

  const universityCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of allSellers) {
      if (!s.universite) continue;
      map.set(s.universite, (map.get(s.universite) ?? 0) + 1);
    }
    return map;
  }, [allSellers]);

  const cityOptions: SearchableOption[] = useMemo(() => {
    const cities = directoryQuery.data?.sehirler ?? [];
    const merged = new Set<string>(cities);
    for (const c of cityCounts.keys()) merged.add(c);

    return Array.from(merged)
      .map((city) => ({
        value: city,
        label: city,
        count: cityCounts.get(city) ?? 0,
      }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label, 'tr-TR');
      })
      .map((item) => ({
        value: item.value,
        label: item.label,
        badge: item.count > 0 ? `${item.count} satıcı` : undefined,
      }));
  }, [directoryQuery.data?.sehirler, cityCounts]);

  const universityOptions: SearchableOption[] = useMemo(() => {
    const dirs = directoryQuery.data?.universiteler ?? [];
    const byName = new Map<string, string>();
    for (const u of dirs) byName.set(u.ad, u.sehir);
    for (const s of allSellers) {
      if (s.universite && !byName.has(s.universite)) {
        byName.set(s.universite, s.sehir ?? '');
      }
    }

    return Array.from(byName.entries())
      .map(([ad, sehir]) => ({
        value: ad,
        label: ad,
        sublabel: sehir || undefined,
        count: universityCounts.get(ad) ?? 0,
      }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label, 'tr-TR');
      })
      .map((item) => ({
        value: item.value,
        label: item.label,
        sublabel: item.sublabel,
        badge: item.count > 0 ? `${item.count} satıcı` : undefined,
      }));
  }, [directoryQuery.data?.universiteler, allSellers, universityCounts]);

  const filteredSellers = useMemo(() => {
    if (tab === 'sehirler' && selectedCity) {
      return allSellers.filter(
        (s) => (s.sehir ?? '').toLocaleLowerCase('tr-TR') === selectedCity.toLocaleLowerCase('tr-TR')
      );
    }
    if (tab === 'universiteler' && selectedUniversity) {
      return allSellers.filter(
        (s) => s.universite.toLocaleLowerCase('tr-TR') === selectedUniversity.toLocaleLowerCase('tr-TR')
      );
    }
    return allSellers;
  }, [allSellers, tab, selectedCity, selectedUniversity]);

  const handleTabChange = (nextTab: FilterTab) => {
    setTab(nextTab);
    if (nextTab === 'tumu') {
      setSelectedCity('');
      setSelectedUniversity('');
    } else if (nextTab === 'sehirler') {
      setSelectedUniversity('');
    } else if (nextTab === 'universiteler') {
      setSelectedCity('');
    }
  };

  const rankBadge = (index: number) => {
    if (index === 0) return 'bg-amber-400 text-slate-950';
    if (index === 1) return 'bg-slate-300 text-slate-950';
    if (index === 2) return 'bg-amber-700 text-white';
    return 'bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border)]';
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--warning-bg)] text-[var(--warning)]">
            <Trophy className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold">En Çok Satış Yapan Öğrenciler</h1>
            <p className="text-xs text-[var(--muted)]">
              Tamamlanan sipariş sayısı, ortalama yıldız puanı ve toplam ciroya göre sıralanır.
            </p>
          </div>
        </div>

        {/* Kategori Sekmeleri: Tümü / Şehirler / Üniversiteler */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[
            { id: 'tumu' as const, label: 'Tümü', icon: Globe },
            { id: 'sehirler' as const, label: 'Şehirler', icon: MapPin },
            { id: 'universiteler' as const, label: 'Üniversiteler', icon: Building2 },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)] hover:border-[var(--primary)]/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Arama Destekli Şehir / Üniversite Seçici */}
        {tab === 'sehirler' && (
          <div className="space-y-2 pt-1">
            <SearchableSelect
              options={cityOptions}
              value={selectedCity}
              onChange={setSelectedCity}
              placeholder="Şehir seç (ör. Burdur, İstanbul, Ankara)..."
              searchPlaceholder="Şehir adı yaz..."
              emptyText="Bu isimde üniversite şehri bulunamadı."
              className="max-w-md"
            />
            {selectedCity && (
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <span>
                  <strong className="text-[var(--text)]">{selectedCity}</strong> şehrinde{' '}
                  <strong className="text-[var(--text)]">{filteredSellers.length}</strong> satıcı
                  listeleniyor.
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCity('')}
                  className="inline-flex items-center gap-0.5 text-[var(--primary)] hover:underline cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  Temizle
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'universiteler' && (
          <div className="space-y-2 pt-1">
            <SearchableSelect
              options={universityOptions}
              value={selectedUniversity}
              onChange={setSelectedUniversity}
              placeholder="Üniversite seç (ör. MAKÜ, İTÜ, ODTÜ)..."
              searchPlaceholder="Üniversite veya şehir adı yaz..."
              emptyText="Bu isimde üniversite bulunamadı."
              className="max-w-lg"
            />
            {selectedUniversity && (
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <span>
                  <strong className="text-[var(--text)]">{selectedUniversity}</strong> için{' '}
                  <strong className="text-[var(--text)]">{filteredSellers.length}</strong> satıcı
                  listeleniyor.
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedUniversity('')}
                  className="inline-flex items-center gap-0.5 text-[var(--primary)] hover:underline cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  Temizle
                </button>
              </div>
            )}
          </div>
        )}
      </Card>

      {leaderboardQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : filteredSellers.length > 0 ? (
        <div className="space-y-3">
          {filteredSellers.map((satici, index) => (
            <Link key={satici.kullaniciId} to={`/satici/${satici.kullaniciId}`} className="block">
              <Card className="p-4 transition-all hover:border-[var(--primary)]/50 hover:-translate-y-0.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${rankBadge(index)}`}
                    >
                      #{index + 1}
                    </span>
                    <SellerAvatar photoUrl={satici.profilFotoUrl} name={satici.adSoyad} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate font-bold text-[var(--text)] hover:text-[var(--primary)]">
                          {satici.adSoyad}
                        </p>
                        {satici.sehir && (
                          <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                            <MapPin className="h-2.5 w-2.5" />
                            {satici.sehir}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[var(--muted)]">
                        {satici.bolum} • {satici.universite}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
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
        <Card className="p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[var(--text)]">
            Seçtiğin filtreye göre henüz tamamlanmış satış kaydı bulunmuyor.
          </p>
          {(selectedCity || selectedUniversity) && (
            <button
              type="button"
              onClick={() => handleTabChange('tumu')}
              className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
            >
              Tüm satıcıları göster
            </button>
          )}
        </Card>
      )}
    </div>
  );
}
