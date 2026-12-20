import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react';

interface Props {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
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

export const MultiSelectSearch = memo(function MultiSelectSearch({
  options,
  selected,
  onChange,
  placeholder = 'Şehirler (Tümü)',
  searchPlaceholder = 'Şehir adı yaz...',
  emptyText = 'Sonuç bulunamadı.',
  className = '',
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const indexedOptions = useMemo(
    () => options.map((opt) => ({ opt, norm: normalizeTr(opt) })),
    [options]
  );

  const filtered = useMemo(() => {
    const q = normalizeTr(query);
    if (!q) return options;
    return indexedOptions.filter((entry) => entry.norm.includes(q)).map((entry) => entry.opt);
  }, [indexedOptions, options, query]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const toggleItem = (city: string) => {
    if (selectedSet.has(city)) {
      onChange(selected.filter((c) => c !== city));
    } else {
      onChange([...selected, city]);
    }
  };

  const summaryText =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? selected[0]
        : `${selected.length} şehir seçili`;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) setQuery('');
            return next;
          });
        }}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-full border px-3.5 text-left text-xs shadow-xs transition-colors cursor-pointer ${
          selected.length > 0 || open
            ? 'border-[var(--primary)] bg-[var(--pill-bg)] ring-1 ring-[var(--primary)]/20'
            : 'border-[var(--pill-border)] bg-[var(--pill-bg)] hover:border-[var(--primary)]/50'
        }`}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <MapPin
            className={`h-3.5 w-3.5 shrink-0 ${
              selected.length > 0 ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
            }`}
          />
          <span
            className={`truncate ${
              selected.length > 0 ? 'font-semibold text-[var(--text)]' : 'text-[var(--pill-text)]'
            }`}
          >
            {summaryText}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {selected.length > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-[10px] font-bold text-white">
              {selected.length}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[var(--muted)] transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl min-w-[240px]">
          <div className="space-y-2 border-b border-[var(--border)] bg-[var(--surface)] p-2.5">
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

            {selected.length > 0 && (
              <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
                <span className="font-semibold text-[var(--primary)]">
                  {selected.length} şehir seçildi
                </span>
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="font-semibold text-[var(--danger)] hover:underline cursor-pointer"
                >
                  Tümünü Temizle
                </button>
              </div>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border)]/50">
            {filtered.length > 0 ? (
              filtered.map((city) => {
                const checked = selectedSet.has(city);
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => toggleItem(city)}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[var(--primary-soft)] text-[var(--primary)] font-semibold'
                        : 'text-[var(--text)] hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        checked
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                          : 'border-[var(--border)] bg-[var(--input)]'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate flex-1">{city}</span>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-5 text-center text-xs text-[var(--muted)]">{emptyText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
