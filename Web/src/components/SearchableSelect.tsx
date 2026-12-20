import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

const VISIBLE_LIMIT = 60;

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
}

interface Props {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  className?: string;
}

function normalizeTr(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

export const SearchableSelect = memo(function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Seçiniz...',
  searchPlaceholder = 'Yazarak ara...',
  emptyText = 'Sonuç bulunamadı.',
  className = '',
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  );

  // Seçeneklerin normalize edilmiş arama metinlerini bir kez ön-hesapla.
  const indexedOptions = useMemo(
    () =>
      options.map((opt) => ({
        opt,
        normHay: normalizeTr(`${opt.label} ${opt.sublabel ?? ''}`),
      })),
    [options]
  );

  const filtered = useMemo(() => {
    const q = normalizeTr(query);
    if (!q) return options;
    return indexedOptions.filter((entry) => entry.normHay.includes(q)).map((entry) => entry.opt);
  }, [indexedOptions, options, query]);

  const visibleOptions = useMemo(() => filtered.slice(0, VISIBLE_LIMIT), [filtered]);
  const hasMore = filtered.length > VISIBLE_LIMIT;

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) setQuery('');
      return next;
    });
  };

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div className="flex items-center">
        <button
          type="button"
          onClick={handleToggle}
          className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-xs transition-colors cursor-pointer ${
            open
              ? 'border-[var(--primary)] bg-[var(--input)] ring-2 ring-[var(--primary)]/20'
              : 'border-[var(--border)] bg-[var(--input)] hover:border-[var(--primary)]/50'
          }`}
        >
          <span
            className={`truncate ${
              selectedOption ? 'font-semibold text-[var(--text)]' : 'text-[var(--muted)]'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {selectedOption?.badge && (
              <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--primary)]">
                {selectedOption.badge}
              </span>
            )}
            <ChevronDown
              className={`h-4 w-4 text-[var(--muted)] transition-transform ${
                open ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {value && (
          <button
            type="button"
            onClick={() => handleSelect('')}
            title="Seçimi temizle"
            aria-label="Seçimi temizle"
            className="ml-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--muted)] hover:border-[var(--danger)]/40 hover:text-[var(--danger)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
          <div className="border-b border-[var(--border)] bg-[var(--surface)] p-2">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] pl-8 pr-8 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Aramayı temizle"
                  className="absolute right-2 rounded-full p-0.5 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border)]/50">
            {visibleOptions.length > 0 ? (
              <>
                {visibleOptions.map((opt) => {
                  const selected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelect(opt.value)}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                          : 'hover:bg-[var(--surface-alt)] text-[var(--text)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className={`truncate ${selected ? 'font-bold' : 'font-medium'}`}>
                          {opt.label}
                        </p>
                        {opt.sublabel && (
                          <p className="truncate text-[10px] text-[var(--muted)]">{opt.sublabel}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {opt.badge && (
                          <span className="rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                            {opt.badge}
                          </span>
                        )}
                        {selected && <Check className="h-3.5 w-3.5 text-[var(--primary)]" />}
                      </div>
                    </button>
                  );
                })}
                {hasMore && (
                  <div className="px-3 py-2 text-center text-[11px] text-[var(--muted)]">
                    İlk {VISIBLE_LIMIT} sonuç gösteriliyor — daraltmak için yazmaya devam edin.
                  </div>
                )}
              </>
            ) : (
              <div className="px-3 py-6 text-center text-xs text-[var(--muted)]">{emptyText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
