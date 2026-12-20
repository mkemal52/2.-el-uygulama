import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  MapPin,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  categoriesApi,
  listingsApi,
  universitiesApi,
  type IlanFiltreParams,
} from '../lib/api';
import { ListingCard } from '../components/ListingCard';
import { MultiSelectSearch } from '../components/MultiSelectSearch';
import { SearchableSelect, type SearchableOption } from '../components/SearchableSelect';
import { Button, Card, Input, Select, Skeleton } from '../components/ui';

const SAYFA_BOYUTU = 12;

export function HomePage() {
  const { user } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [kategoriId, setKategoriId] = useState<number | undefined>(undefined);
  const [tur, setTur] = useState<string>('');
  const [durum, setDurum] = useState<string>('');
  const [minFiyat, setMinFiyat] = useState<string>('');
  const [maxFiyat, setMaxFiyat] = useState<string>('');
  const [universite, setUniversite] = useState<string>('');
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [siralama, setSiralama] = useState<string>('EnYeni');
  const [sayfa, setSayfa] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
    staleTime: 10 * 60 * 1000,
  });

  const universitiesQuery = useQuery({
    queryKey: ['universities'],
    queryFn: universitiesApi.list,
    staleTime: 5 * 60 * 1000,
  });

  const directoryQuery = useQuery({
    queryKey: ['universities', 'directory'],
    queryFn: universitiesApi.directory,
    staleTime: 10 * 60 * 1000,
  });

  const cityOptions = directoryQuery.data?.sehirler ?? [];

  const universityOptions = useMemo<SearchableOption[]>(() => {
    const activeSet = new Set(
      (universitiesQuery.data ?? []).map((u) => u.toLocaleLowerCase('tr-TR'))
    );
    const citySet = new Set(selectedCities.map((c) => c.toLocaleLowerCase('tr-TR')));
    const dirList = directoryQuery.data?.universiteler ?? [];

    const map = new Map<string, { ad: string; sehir?: string }>();
    for (const u of dirList) {
      map.set(u.ad.toLocaleLowerCase('tr-TR'), { ad: u.ad, sehir: u.sehir });
    }
    for (const u of universitiesQuery.data ?? []) {
      const key = u.toLocaleLowerCase('tr-TR');
      if (!map.has(key)) map.set(key, { ad: u });
    }
    if (user?.universite && user.universite !== 'Öğrencidenn Yönetimi') {
      const key = user.universite.toLocaleLowerCase('tr-TR');
      if (!map.has(key)) map.set(key, { ad: user.universite });
    }

    const items = Array.from(map.values()).sort((a, b) => {
      const aInCity = a.sehir ? citySet.has(a.sehir.toLocaleLowerCase('tr-TR')) : false;
      const bInCity = b.sehir ? citySet.has(b.sehir.toLocaleLowerCase('tr-TR')) : false;
      if (citySet.size > 0 && aInCity !== bInCity) return aInCity ? -1 : 1;

      const aActive = activeSet.has(a.ad.toLocaleLowerCase('tr-TR'));
      const bActive = activeSet.has(b.ad.toLocaleLowerCase('tr-TR'));
      if (aActive !== bActive) return aActive ? -1 : 1;

      return a.ad.localeCompare(b.ad, 'tr');
    });

    return items.map((item) => ({
      value: item.ad,
      label: item.ad,
      sublabel: item.sehir,
      badge: activeSet.has(item.ad.toLocaleLowerCase('tr-TR')) ? 'İlan var' : undefined,
    }));
  }, [directoryQuery.data?.universiteler, universitiesQuery.data, selectedCities, user?.universite]);

  const minVal = minFiyat !== '' ? Number(minFiyat) : undefined;
  const maxVal = maxFiyat !== '' ? Number(maxFiyat) : undefined;
  const priceRangeInvalid =
    minVal !== undefined &&
    maxVal !== undefined &&
    Number.isFinite(minVal) &&
    Number.isFinite(maxVal) &&
    minVal > maxVal;

  const filterParams: IlanFiltreParams = {
    q: appliedSearch || undefined,
    kategoriId,
    tur: tur || undefined,
    durum: durum || undefined,
    minFiyat: !priceRangeInvalid && minVal !== undefined && Number.isFinite(minVal) ? minVal : undefined,
    maxFiyat: !priceRangeInvalid && maxVal !== undefined && Number.isFinite(maxVal) ? maxVal : undefined,
    universite: universite || undefined,
    sehirler: selectedCities.length > 0 ? selectedCities : undefined,
    siralama,
    sayfa,
    sayfaBoyutu: SAYFA_BOYUTU,
  };

  const listingsQuery = useQuery({
    queryKey: ['listings', filterParams],
    queryFn: () => listingsApi.list(filterParams),
  });

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    setSayfa(1);
  };

  const handleReset = () => {
    setSearchInput('');
    setAppliedSearch('');
    setKategoriId(undefined);
    setTur('');
    setDurum('');
    setMinFiyat('');
    setMaxFiyat('');
    setUniversite('');
    setSelectedCities([]);
    setSiralama('EnYeni');
    setSayfa(1);
  };

  const activeFilterCount =
    (tur ? 1 : 0) +
    (durum ? 1 : 0) +
    (minFiyat ? 1 : 0) +
    (maxFiyat ? 1 : 0) +
    (universite ? 1 : 0) +
    selectedCities.length +
    (siralama !== 'EnYeni' ? 1 : 0);

  const hasActiveFilters = Boolean(appliedSearch || kategoriId || activeFilterCount > 0);

  const myUniv =
    user?.universite && user.universite !== 'Öğrencidenn Yönetimi' ? user.universite : null;
  const onlyMyUniv = Boolean(myUniv && universite === myUniv);

  const data = listingsQuery.data;

  return (
    <div className="mx-auto max-w-7xl space-y-3 sm:space-y-5 px-2.5 py-3 sm:px-6 sm:py-6">
      <section
        style={{
          background: 'var(--hero-bg)',
          borderColor: 'var(--hero-border)',
          color: 'var(--hero-text)',
        }}
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl border p-3.5 sm:p-8 shadow-sm"
      >
        {/* Yumuşak dekoratif ışık halkaları */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-white/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-white/20 blur-2xl"
        />

        <div className="relative z-10 flex flex-row items-center justify-between gap-3">
          <div className="max-w-2xl space-y-1 sm:space-y-2 min-w-0">
            <span
              style={{
                background: 'var(--hero-badge-bg)',
                color: 'var(--hero-badge-text)',
                borderColor: 'var(--hero-badge-border)',
              }}
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-medium backdrop-blur-sm"
            >
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-400" />
              Tüm Üniversiteler
            </span>
            <h1 className="text-sm font-bold leading-snug tracking-tight sm:text-3xl">
              Kampüs içinde güvenle al, sat
              <span className="hidden sm:inline"> veya ihtiyacını paylaş</span>
            </h1>
            <p style={{ color: 'var(--hero-muted)' }} className="hidden sm:block text-sm">
              Ders kitapları, elektronik, yurt eşyaları ve daha fazlası doğrudan öğrenciler arasında.
            </p>
          </div>
          <Link
            to="/ilan-ver"
            style={{
              background: 'var(--primary-gradient)',
              boxShadow: 'var(--primary-shadow)',
            }}
            className="inline-flex h-9 sm:h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 sm:px-6 text-xs sm:text-sm font-semibold text-white transition-all hover:opacity-95"
          >
            <PlusCircle className="h-4 w-4 sm:h-5 sm:w-5" />
            <span>İlan Ver</span>
          </Link>
        </div>
      </section>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => {
            setKategoriId(undefined);
            setSayfa(1);
          }}
          style={
            kategoriId === undefined
              ? {
                  background: 'var(--primary-gradient)',
                  color: '#ffffff',
                  borderColor: 'transparent',
                  boxShadow: 'var(--primary-shadow)',
                }
              : {
                  background: 'var(--pill-bg)',
                  borderColor: 'var(--pill-border)',
                  color: 'var(--pill-text)',
                }
          }
          className="shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer hover:opacity-95"
        >
          Tüm Kategoriler
        </button>
        {categoriesQuery.data?.map((kat) => {
          const aktif = kategoriId === kat.kategoriId;
          return (
            <button
              key={kat.kategoriId}
              type="button"
              onClick={() => {
                setKategoriId(kat.kategoriId);
                setSayfa(1);
              }}
              style={
                aktif
                  ? {
                      background: 'var(--primary-gradient)',
                      color: '#ffffff',
                      borderColor: 'transparent',
                      boxShadow: 'var(--primary-shadow)',
                    }
                  : {
                      background: 'var(--pill-bg)',
                      borderColor: 'var(--pill-border)',
                      color: 'var(--pill-text)',
                    }
              }
              className="shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-all cursor-pointer hover:opacity-95"
            >
              {kat.kategoriAdi}
            </button>
          );
        })}
      </div>

      <div className="relative z-20 space-y-2.5">
        <form onSubmit={handleSearchSubmit} className="space-y-2.5">
          {/* Arama Satırı + Mobilde Filtre Aç/Kapat Düğmesi */}
          <div className="flex items-center gap-2 md:hidden">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted)]" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Ne arıyorsun?"
                className="h-9 rounded-full bg-[var(--pill-bg)] border-[var(--pill-border)] pl-9 text-xs shadow-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((o) => !o)}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                mobileFiltersOpen || activeFilterCount > 0
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                  : 'border-[var(--pill-border)] bg-[var(--pill-bg)] text-[var(--pill-text)]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filtrele
              {activeFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          <div
            className={`${
              mobileFiltersOpen ? 'grid' : 'hidden'
            } grid-cols-2 gap-2 md:grid md:grid-cols-12 md:gap-2.5`}
          >
            <div className="relative hidden md:block md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--muted)]" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Başlık, açıklama veya kategori ara..."
                className="rounded-full bg-[var(--pill-bg)] border-[var(--pill-border)] pl-10 shadow-xs"
              />
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="İlan Türü"
                value={tur}
                onChange={(e) => {
                  setTur(e.target.value);
                  setSayfa(1);
                }}
                className="rounded-full bg-[var(--pill-bg)] border-[var(--pill-border)] shadow-xs"
              >
                <option value="">Tümü (Satış & İhtiyaç)</option>
                <option value="SATIS">Satış İlanları</option>
                <option value="IHTIYAC">İhtiyaç İlanları</option>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="Ürün Durumu"
                value={durum}
                onChange={(e) => {
                  setDurum(e.target.value);
                  setSayfa(1);
                }}
                className="rounded-full bg-[var(--pill-bg)] border-[var(--pill-border)] shadow-xs"
              >
                <option value="">Tüm Durumlar</option>
                <option value="Sifir">Sıfır</option>
                <option value="YeniGibi">Yeni Gibi</option>
                <option value="Iyi">İyi</option>
                <option value="Orta">Orta</option>
              </Select>
            </div>

            <div className="col-span-2 flex gap-2 md:col-span-2">
              <Input
                type="number"
                min={0}
                placeholder="Min ₺"
                value={minFiyat}
                onChange={(e) => {
                  setMinFiyat(e.target.value);
                  setSayfa(1);
                }}
                className="rounded-full bg-[var(--pill-bg)] border-[var(--pill-border)] shadow-xs"
              />
              <Input
                type="number"
                min={0}
                placeholder="Max ₺"
                value={maxFiyat}
                onChange={(e) => {
                  setMaxFiyat(e.target.value);
                  setSayfa(1);
                }}
                className="rounded-full bg-[var(--pill-bg)] border-[var(--pill-border)] shadow-xs"
              />
            </div>

            <div className="col-span-2 flex gap-2 md:col-span-2">
              <Select
                aria-label="Sıralama"
                value={siralama}
                onChange={(e) => {
                  setSiralama(e.target.value);
                  setSayfa(1);
                }}
                className="rounded-full bg-[var(--pill-bg)] border-[var(--pill-border)] shadow-xs"
              >
                <option value="EnYeni">En Yeni</option>
                <option value="EnEski">En Eski</option>
                <option value="EnUcuz">En Ucuz</option>
                <option value="EnPahali">En Pahalı</option>
                <option value="EnCokGoruntulenen">En Çok Görüntülenen</option>
              </Select>
              <button
                type="submit"
                style={{
                  background: 'var(--primary-gradient)',
                  boxShadow: 'var(--primary-shadow)',
                }}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-full px-5 text-sm font-semibold text-white transition-all hover:opacity-95 cursor-pointer"
              >
                Ara
              </button>
            </div>
          </div>
        </form>

        <div className={`${mobileFiltersOpen ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-2.5`}>
          {cityOptions.length > 0 && (
            <div className="w-full sm:w-64">
              <MultiSelectSearch
                options={cityOptions}
                selected={selectedCities}
                onChange={(next) => {
                  setSelectedCities(next);
                  setSayfa(1);
                }}
                placeholder="Şehirler (Tümü)"
                searchPlaceholder="Şehir adı yaz..."
                emptyText="Şehir bulunamadı."
              />
            </div>
          )}

          {(universityOptions.length > 0 || myUniv) && (
            <div className="w-full sm:w-80">
              <SearchableSelect
                options={universityOptions}
                value={universite}
                onChange={(next) => {
                  setUniversite(next);
                  setSayfa(1);
                }}
                placeholder="Tüm Üniversiteler"
                searchPlaceholder="Üniversite veya şehir yaz..."
                emptyText="Üniversite bulunamadı."
              />
            </div>
          )}

          {myUniv && (
            <button
              type="button"
              onClick={() => {
                setUniversite(onlyMyUniv ? '' : myUniv);
                setSayfa(1);
              }}
              style={
                onlyMyUniv
                  ? {
                      background: 'var(--primary-gradient)',
                      color: '#ffffff',
                      borderColor: 'transparent',
                      boxShadow: 'var(--primary-shadow)',
                    }
                  : {
                      background: 'var(--pill-bg)',
                      borderColor: 'var(--pill-border)',
                      color: 'var(--pill-text)',
                    }
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-all cursor-pointer hover:opacity-95"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Sadece Kendi Üniversitem
            </button>
          )}
        </div>

        {selectedCities.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedCities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setSelectedCities((prev) => prev.filter((c) => c !== city));
                  setSayfa(1);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--primary)]/30 bg-[var(--primary-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--primary)] hover:opacity-85 cursor-pointer"
              >
                <MapPin className="h-3 w-3" />
                {city}
                <X className="h-3 w-3" />
              </button>
            ))}
            {selectedCities.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCities([]);
                  setSayfa(1);
                }}
                className="px-2 py-1 text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
              >
                Şehirleri temizle
              </button>
            )}
          </div>
        )}

        {priceRangeInvalid && (
          <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-3.5 py-2 text-xs font-medium text-[var(--warning)]">
            Minimum fiyat maksimum fiyattan büyük olamaz. Sonuçlar fiyat aralığı uygulanmadan gösteriliyor.
          </div>
        )}

        {/* Mobilde hızlı "Üniversitem" düğmesi */}
        {myUniv && !mobileFiltersOpen && (
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => {
                setUniversite(onlyMyUniv ? '' : myUniv);
                setSayfa(1);
              }}
              style={
                onlyMyUniv
                  ? {
                      background: 'var(--primary-gradient)',
                      color: '#ffffff',
                      borderColor: 'transparent',
                      boxShadow: 'var(--primary-shadow)',
                    }
                  : {
                      background: 'var(--pill-bg)',
                      borderColor: 'var(--pill-border)',
                      color: 'var(--pill-text)',
                    }
              }
              className="inline-flex h-7 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold transition-all cursor-pointer"
            >
              <GraduationCap className="h-3 w-3" />
              {onlyMyUniv ? 'Üniversitem (Aktif)' : 'Sadece Üniversitem'}
            </button>
          </div>
        )}

        {hasActiveFilters && (
          <div className="flex items-center justify-between px-1 text-xs text-[var(--muted)]">
            <span>
              {data ? `${data.toplamKayit} ilan listeleniyor` : 'Filtre uygulanıyor...'}
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Filtreleri Temizle
            </button>
          </div>
        )}
      </div>

      {listingsQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Card key={idx} className="overflow-hidden p-2.5 sm:p-4 space-y-2 sm:space-y-3">
              <Skeleton className="aspect-square sm:aspect-[4/3] w-full" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3.5 w-4/5" />
              <Skeleton className="h-3 w-2/3" />
            </Card>
          ))}
        </div>
      ) : listingsQuery.isError ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm text-[var(--danger)]">
            İlanlar yüklenirken bir hata oluştu. Lütfen tekrar deneyin.
          </p>
          <Button variant="outline" onClick={() => listingsQuery.refetch()}>
            Yeniden Dene
          </Button>
        </Card>
      ) : data && data.ogeler.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {data.ogeler.map((ilan) => (
              <ListingCard key={ilan.ilanId} ilan={ilan} />
            ))}
          </div>

          {data.toplamSayfa > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={sayfa <= 1}
                onClick={() => setSayfa((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Önceki
              </Button>
              <span className="text-sm text-[var(--muted)]">
                Sayfa <strong className="text-[var(--text)]">{data.sayfa}</strong> /{' '}
                {data.toplamSayfa}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={sayfa >= data.toplamSayfa}
                onClick={() => setSayfa((p) => Math.min(data.toplamSayfa, p + 1))}
              >
                Sonraki
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card className="p-12 text-center space-y-3">
          <p className="text-base font-semibold">Aramanıza uygun ilan bulunamadı</p>
          <p className="text-sm text-[var(--muted)]">
            Filtreleri değiştirebilir veya ilk ilanı siz oluşturabilirsiniz.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            {hasActiveFilters && (
              <Button variant="outline" onClick={handleReset}>
                Filtreleri Temizle
              </Button>
            )}
            <Link to="/ilan-ver">
              <Button>İlan Ver</Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
