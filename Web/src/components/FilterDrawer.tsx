import { useEffect } from 'react';
import { Check, GraduationCap, MapPin, SlidersHorizontal, X } from 'lucide-react';
import type { KategoriDto } from '../lib/api';
import { MultiSelectSearch } from './MultiSelectSearch';
import { SearchableSelect, type SearchableOption } from './SearchableSelect';
import { Button, Input } from './ui';

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  categories: KategoriDto[];
  selectedCategories: number[];
  onSelectedCategoriesChange: (ids: number[]) => void;
  tur: string;
  onTurChange: (v: string) => void;
  durum: string;
  onDurumChange: (v: string) => void;
  minFiyat: string;
  maxFiyat: string;
  onMinFiyatChange: (v: string) => void;
  onMaxFiyatChange: (v: string) => void;
  priceRangeInvalid: boolean;
  cityOptions: string[];
  selectedCities: string[];
  onSelectedCitiesChange: (cities: string[]) => void;
  universityOptions: SearchableOption[];
  universite: string;
  onUniversiteChange: (v: string) => void;
  myUniv: string | null;
  onlyMyUniv: boolean;
  activeFilterCount: number;
  totalCount?: number;
  isLoading: boolean;
  onReset: () => void;
}

const TUR_OPTIONS = [
  { value: '', label: 'Tümü' },
  { value: 'SATIS', label: 'Satış' },
  { value: 'IHTIYAC', label: 'İhtiyaç' },
];

const DURUM_OPTIONS = [
  { value: '', label: 'Tümü' },
  { value: 'Sifir', label: 'Sıfır' },
  { value: 'YeniGibi', label: 'Yeni Gibi' },
  { value: 'Iyi', label: 'İyi' },
  { value: 'Orta', label: 'Orta' },
];

const QUICK_PRICES = [
  { label: '0 – 250 ₺', min: '0', max: '250' },
  { label: '250 – 1.000 ₺', min: '250', max: '1000' },
  { label: '1.000 – 5.000 ₺', min: '1000', max: '5000' },
  { label: '5.000 ₺+', min: '5000', max: '' },
];

export function FilterDrawer({
  open,
  onClose,
  categories,
  selectedCategories,
  onSelectedCategoriesChange,
  tur,
  onTurChange,
  durum,
  onDurumChange,
  minFiyat,
  maxFiyat,
  onMinFiyatChange,
  onMaxFiyatChange,
  priceRangeInvalid,
  cityOptions,
  selectedCities,
  onSelectedCitiesChange,
  universityOptions,
  universite,
  onUniversiteChange,
  myUniv,
  onlyMyUniv,
  activeFilterCount,
  totalCount,
  isLoading,
  onReset,
}: FilterDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const pillStyle = (active: boolean) =>
    active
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
        };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Filtrele"
    >
      <aside className="relative flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        {/* Sticky Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-[var(--text)]">Filtrele</h2>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-[11px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Filtre panelini kapat"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 pb-52 divide-y divide-[var(--border)]">
          {/* 1. Kategoriler (Çoklu Seçim) */}
          <section className="pb-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                Kategoriler{selectedCategories.length > 0 ? ` (${selectedCategories.length})` : ''}
              </h3>
              {selectedCategories.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSelectedCategoriesChange([])}
                  className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Temizle
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSelectedCategoriesChange([])}
                style={pillStyle(selectedCategories.length === 0)}
                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer hover:opacity-95"
              >
                Tümü
              </button>
              {categories.map((kat) => {
                const active = selectedCategories.includes(kat.kategoriId);
                return (
                  <button
                    key={kat.kategoriId}
                    type="button"
                    onClick={() => {
                      onSelectedCategoriesChange(
                        active
                          ? selectedCategories.filter((id) => id !== kat.kategoriId)
                          : [...selectedCategories, kat.kategoriId]
                      );
                    }}
                    style={pillStyle(active)}
                    className="inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer hover:opacity-95"
                  >
                    {active && <Check className="h-3 w-3 shrink-0" />}
                    {kat.kategoriAdi}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. İlan Türü */}
          <section className="py-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              İlan Türü
            </h3>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] p-1">
              {TUR_OPTIONS.map((opt) => {
                const active = tur === opt.value;
                return (
                  <button
                    key={opt.value || 'all'}
                    type="button"
                    onClick={() => onTurChange(opt.value)}
                    style={
                      active
                        ? {
                            background: 'var(--primary-gradient)',
                            color: '#ffffff',
                            boxShadow: 'var(--primary-shadow)',
                          }
                        : undefined
                    }
                    className={`h-9 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? ''
                        : 'text-[var(--muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--text)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Ürün Durumu */}
          <section className="py-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Ürün Durumu
            </h3>
            <div className="flex flex-wrap gap-2">
              {DURUM_OPTIONS.map((opt) => (
                <button
                  key={opt.value || 'all'}
                  type="button"
                  onClick={() => onDurumChange(opt.value)}
                  style={pillStyle(durum === opt.value)}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer hover:opacity-95"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* 4. Fiyat Aralığı */}
          <section className="py-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                Fiyat Aralığı (₺)
              </h3>
              {(minFiyat || maxFiyat) && (
                <button
                  type="button"
                  onClick={() => {
                    onMinFiyatChange('');
                    onMaxFiyatChange('');
                  }}
                  className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Sıfırla
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--muted)]">En Az (₺)</label>
                <Input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={minFiyat}
                  onChange={(e) => onMinFiyatChange(e.target.value)}
                  className="rounded-xl bg-[var(--input)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--muted)]">En Çok (₺)</label>
                <Input
                  type="number"
                  min={0}
                  placeholder="Sınırsız"
                  value={maxFiyat}
                  onChange={(e) => onMaxFiyatChange(e.target.value)}
                  className="rounded-xl bg-[var(--input)]"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRICES.map((qp) => {
                const active = minFiyat === qp.min && maxFiyat === qp.max;
                return (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => {
                      onMinFiyatChange(active ? '' : qp.min);
                      onMaxFiyatChange(active ? '' : qp.max);
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)] hover:border-[var(--primary)]/50'
                    }`}
                  >
                    {qp.label}
                  </button>
                );
              })}
            </div>
            {priceRangeInvalid && (
              <p className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-3 py-2 text-[11px] font-medium text-[var(--warning)]">
                En az fiyat en çok fiyattan büyük olamaz.
              </p>
            )}
          </section>

          {/* 5. Konum & Kampüs */}
          <section className="pt-5 space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Konum &amp; Kampüs
            </h3>

            {cityOptions.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[var(--muted)]">Şehirler</label>
                <MultiSelectSearch
                  options={cityOptions}
                  selected={selectedCities}
                  onChange={onSelectedCitiesChange}
                  placeholder="Şehirler (Tümü)"
                  searchPlaceholder="Şehir adı yaz..."
                  emptyText="Şehir bulunamadı."
                />
                {selectedCities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedCities.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() =>
                          onSelectedCitiesChange(selectedCities.filter((c) => c !== city))
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--primary)]/30 bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)] hover:opacity-85 cursor-pointer"
                      >
                        <MapPin className="h-3 w-3" />
                        {city}
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(universityOptions.length > 0 || myUniv) && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[var(--muted)]">Üniversite</label>
                <SearchableSelect
                  options={universityOptions}
                  value={universite}
                  onChange={onUniversiteChange}
                  placeholder="Tüm Üniversiteler"
                  searchPlaceholder="Üniversite veya şehir yaz..."
                  emptyText="Üniversite bulunamadı."
                />
              </div>
            )}

            {myUniv && (
              <button
                type="button"
                onClick={() => onUniversiteChange(onlyMyUniv ? '' : myUniv)}
                style={pillStyle(onlyMyUniv)}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-all cursor-pointer hover:opacity-95"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                {onlyMyUniv ? 'Sadece Kendi Üniversitem (Aktif)' : 'Sadece Kendi Üniversitem'}
              </button>
            )}
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="flex items-center gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            disabled={activeFilterCount === 0}
            className="h-10 rounded-full px-5 text-xs font-semibold"
          >
            Temizle
          </Button>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'var(--primary-gradient)',
              boxShadow: 'var(--primary-shadow)',
            }}
            className="inline-flex h-10 flex-1 items-center justify-center rounded-full px-5 text-xs font-bold text-white transition-all hover:opacity-95 cursor-pointer"
          >
            {isLoading
              ? 'Güncelleniyor...'
              : `Sonuçları Göster${totalCount !== undefined ? ` (${totalCount} ilan)` : ''}`}
          </button>
        </div>
      </aside>
    </div>
  );
}
