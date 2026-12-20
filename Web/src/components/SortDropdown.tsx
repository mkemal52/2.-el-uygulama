import { useEffect, useRef, useState, type ComponentType } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpDown,
  ArrowUpNarrowWide,
  Check,
  ChevronDown,
  Clock,
  History,
  TrendingUp,
} from 'lucide-react';

interface SortOption {
  value: string;
  label: string;
  shortLabel: string;
  desc: string;
  icon: ComponentType<{ className?: string }>;
}

const SORT_OPTIONS: SortOption[] = [
  {
    value: 'EnYeni',
    label: 'En Yeniler',
    shortLabel: 'En Yeniler',
    desc: 'Tarihe göre yeniden eskiye',
    icon: Clock,
  },
  {
    value: 'EnUcuz',
    label: 'Fiyat: Artan',
    shortLabel: 'Fiyat: Artan',
    desc: 'Düşükten yükseğe',
    icon: ArrowUpNarrowWide,
  },
  {
    value: 'EnPahali',
    label: 'Fiyat: Azalan',
    shortLabel: 'Fiyat: Azalan',
    desc: 'Yüksekten düşüğe',
    icon: ArrowDownWideNarrow,
  },
  {
    value: 'EnCokGoruntulenen',
    label: 'En Çok Görüntülenen',
    shortLabel: 'Popüler',
    desc: 'Görüntülenme sayısına göre',
    icon: TrendingUp,
  },
  {
    value: 'EnEski',
    label: 'En Eskiler',
    shortLabel: 'En Eskiler',
    desc: 'Tarihe göre eskiden yeniye',
    icon: History,
  },
];

interface SortDropdownProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SortDropdown({ value, onChange, className = '' }: SortDropdownProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const selected = SORT_OPTIONS.find((o) => o.value === value) ?? SORT_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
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
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Sıralama ölçütü"
        className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold text-[var(--text)] shadow-xs transition-all cursor-pointer whitespace-nowrap ${
          open
            ? 'border-[var(--primary)] bg-[var(--pill-bg)] ring-2 ring-[var(--primary)]/20'
            : 'border-[var(--pill-border)] bg-[var(--pill-bg)] hover:border-[var(--primary)]/50'
        }`}
      >
        <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
        <span className="hidden sm:inline font-medium text-[var(--muted)]">Sırala:</span>
        <span>{selected.shortLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Sıralama seçenekleri"
          className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl"
        >
          {SORT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = opt.value === selected.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                    : 'text-[var(--text)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    active
                      ? 'bg-[var(--primary)]/15 text-[var(--primary)]'
                      : 'bg-[var(--surface-alt)] text-[var(--muted)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-xs ${active ? 'font-bold' : 'font-semibold'}`}>
                    {opt.label}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">{opt.desc}</p>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
