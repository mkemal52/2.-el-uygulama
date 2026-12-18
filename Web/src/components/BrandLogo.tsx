interface BrandIconProps {
  className?: string;
}

export function BrandIcon({ className = 'h-9 w-9' }: BrandIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      className={className}
      aria-hidden="true"
    >
      <rect x="8" y="8" width="102" height="102" rx="26" fill="#19976E" />
      <g fill="#FF85C0">
        <polygon points="59,30 96,46 59,62 22,46" />
        <path d="M38,54 L38,68 C38,76 80,76 80,68 L80,54 L59,63 Z" />
        <rect x="89" y="45" width="4.5" height="27" rx="2.25" />
        <circle cx="91.25" cy="74" r="5" />
      </g>
      <circle cx="96" cy="96" r="22" fill="#F2A42A" stroke="#FFFFFF" strokeWidth="5" />
      <text
        x="96"
        y="104.5"
        textAnchor="middle"
        fontFamily="Segoe UI, Inter, Arial, sans-serif"
        fontSize="25"
        fontWeight="700"
        fill="#1E1B16"
      >
        ₺
      </text>
    </svg>
  );
}

interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  stacked?: boolean;
  className?: string;
}

export function BrandLogo({
  compact = false,
  showTagline = false,
  stacked = false,
  className = '',
}: BrandLogoProps) {
  if (compact) {
    return <BrandIcon className={`h-9 w-9 shrink-0 ${className}`} />;
  }

  if (stacked) {
    return (
      <div
        style={{ background: 'var(--brand-pill-bg)' }}
        className={`mx-auto inline-flex flex-col items-center gap-1.5 rounded-2xl px-4 py-3 text-center ${className}`}
      >
        <BrandIcon className="h-14 w-14 drop-shadow-sm" />
        <div className="leading-tight">
          <span className="block text-xl font-extrabold tracking-tight text-white">
            Öğrencidenn
          </span>
          {showTagline && (
            <span className="block text-[11px] font-medium text-white/85">
              öğrenciden öğrenciye
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ background: 'var(--brand-pill-bg)' }}
      className={`inline-flex items-center gap-2 rounded-2xl px-2 py-1 min-w-0 ${className}`}
    >
      <BrandIcon className="h-9 w-9 shrink-0 drop-shadow-xs" />
      <div className="min-w-0 leading-tight">
        <span className="block truncate text-base font-extrabold tracking-tight text-white">
          Öğrencidenn
        </span>
        {showTagline && (
          <span className="block truncate text-[10px] font-medium text-white/85">
            öğrenciden öğrenciye
          </span>
        )}
      </div>
    </div>
  );
}
