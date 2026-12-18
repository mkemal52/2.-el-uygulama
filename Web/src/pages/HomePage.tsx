import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  categoriesApi,
  listingsApi,
  type IlanFiltreParams,
} from '../lib/api';
import { ListingCard } from '../components/ListingCard';
import { Button, Card, Input, Select, Skeleton } from '../components/ui';

const SAYFA_BOYUTU = 12;

export function HomePage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [kategoriId, setKategoriId] = useState<number | undefined>(undefined);
  const [tur, setTur] = useState<string>('');
  const [durum, setDurum] = useState<string>('');
  const [minFiyat, setMinFiyat] = useState<string>('');
  const [maxFiyat, setMaxFiyat] = useState<string>('');
  const [siralama, setSiralama] = useState<string>('EnYeni');
  const [sayfa, setSayfa] = useState<number>(1);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
    staleTime: 10 * 60 * 1000,
  });

  const filterParams: IlanFiltreParams = {
    q: appliedSearch || undefined,
    kategoriId,
    tur: tur || undefined,
    durum: durum || undefined,
    minFiyat: minFiyat ? Number(minFiyat) : undefined,
    maxFiyat: maxFiyat ? Number(maxFiyat) : undefined,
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
    setSiralama('EnYeni');
    setSayfa(1);
  };

  const hasActiveFilters = Boolean(
    appliedSearch || kategoriId || tur || durum || minFiyat || maxFiyat || siralama !== 'EnYeni'
  );

  const data = listingsQuery.data;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-br from-[var(--primary)]/18 via-[var(--surface)] to-[var(--secondary)]/18 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-1 text-xs font-medium text-[var(--primary)]">
              <Sparkles className="h-3.5 w-3.5" />
              Burdur MAKÜ Kampüs Pazaryeri
            </span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Kampüs içinde güvenle al, sat veya ihtiyacını paylaş
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Ders kitapları, elektronik, yurt eşyaları ve daha fazlası doğrudan öğrenciler arasında.
            </p>
          </div>
          <Link to="/ilan-ver" className="shrink-0">
            <Button size="lg" className="w-full sm:w-auto">
              <PlusCircle className="h-5 w-5" />
              Hemen İlan Ver
            </Button>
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
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            kategoriId === undefined
              ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-alt)]'
          }`}
        >
          Tüm Kategoriler
        </button>
        {categoriesQuery.data?.map((kat) => (
          <button
            key={kat.kategoriId}
            type="button"
            onClick={() => {
              setKategoriId(kat.kategoriId);
              setSayfa(1);
            }}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              kategoriId === kat.kategoriId
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-alt)]'
            }`}
          >
            {kat.kategoriAdi}
          </button>
        ))}
      </div>

      <Card className="relative z-20 p-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--muted)]" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Başlık, açıklama veya kategori ara..."
              className="pl-9"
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
            >
              <option value="">Tüm Durumlar</option>
              <option value="Sifir">Sıfır</option>
              <option value="YeniGibi">Yeni Gibi</option>
              <option value="Iyi">İyi</option>
              <option value="Orta">Orta</option>
            </Select>
          </div>

          <div className="flex gap-2 md:col-span-2">
            <Input
              type="number"
              min={0}
              placeholder="Min ₺"
              value={minFiyat}
              onChange={(e) => {
                setMinFiyat(e.target.value);
                setSayfa(1);
              }}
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
            />
          </div>

          <div className="flex gap-2 md:col-span-2">
            <Select
              aria-label="Sıralama"
              value={siralama}
              onChange={(e) => {
                setSiralama(e.target.value);
                setSayfa(1);
              }}
            >
              <option value="EnYeni">En Yeni</option>
              <option value="EnEski">En Eski</option>
              <option value="EnUcuz">En Ucuz</option>
              <option value="EnPahali">En Pahalı</option>
              <option value="EnCokGoruntulenen">En Çok Görüntülenen</option>
            </Select>
            <Button type="submit" size="md" className="shrink-0">
              Ara
            </Button>
          </div>
        </form>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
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
      </Card>

      {listingsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Card key={idx} className="overflow-hidden p-4 space-y-3">
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-6 w-1/2" />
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
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
