import {
  Children,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ChangeEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type OptionHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Check, ChevronDown } from 'lucide-react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: ButtonProps) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-[var(--primary)] text-[var(--primary-fg)] hover:bg-[var(--primary-hover)] shadow-sm',
    secondary:
      'bg-[var(--surface-alt)] text-[var(--text)] hover:brightness-95 border border-[var(--border)]',
    outline:
      'border border-[var(--border)] bg-transparent text-[var(--text)] hover:bg-[var(--surface-alt)]',
    ghost: 'bg-transparent text-[var(--text)] hover:bg-[var(--surface-alt)]',
    danger: 'bg-[var(--danger)] text-white hover:opacity-90',
  };

  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-xs rounded-lg',
    md: 'h-10 px-4 text-sm rounded-xl',
    lg: 'h-11 px-5 text-base rounded-xl',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/50',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--input)] px-3.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] transition-all focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/25',
        className
      )}
      {...props}
    />
  );
}

interface ParsedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

function extractOptions(children: ReactNode): ParsedOption[] {
  const result: ParsedOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<OptionHTMLAttributes<HTMLOptionElement>>(child)) return;
    if (child.type === 'option') {
      const rawVal = child.props.value;
      const label =
        typeof child.props.children === 'string' || typeof child.props.children === 'number'
          ? String(child.props.children)
          : Children.toArray(child.props.children).join('');
      result.push({
        value: rawVal !== undefined ? String(rawVal) : label,
        label,
        disabled: child.props.disabled,
      });
    }
  });
  return result;
}

export function Select({
  className,
  children,
  value,
  defaultValue,
  onChange,
  disabled,
  'aria-label': ariaLabel,
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const options = useMemo(() => extractOptions(children), [children]);
  const [open, setOpen] = useState(false);
  const [internalValue, setInternalValue] = useState<string>(() =>
    defaultValue !== undefined ? String(defaultValue) : options[0]?.value ?? ''
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedValue = value !== undefined ? String(value) : internalValue;
  const selectedOption =
    options.find((opt) => opt.value === selectedValue) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (opt: ParsedOption) => {
    if (opt.disabled) return;
    if (value === undefined) setInternalValue(opt.value);
    setOpen(false);
    onChange?.({
      target: { value: opt.value },
      currentTarget: { value: opt.value },
    } as ChangeEvent<HTMLSelectElement>);
  };

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1 w-full">
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--input)] px-3.5 text-left text-sm text-[var(--text)] transition-all hover:border-[var(--primary)]/50 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/25 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
          open && 'border-[var(--primary)] ring-2 ring-[var(--primary)]/25',
          className
        )}
      >
        <span className="truncate">{selectedOption?.label ?? 'Seçiniz'}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200',
            open && 'rotate-180 text-[var(--primary)]'
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="animate-dropdown-in absolute left-0 right-0 z-50 mt-1.5 max-h-60 min-w-[160px] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-1.5 shadow-xl"
        >
          {options.map((opt) => {
            const isSelected = opt.value === selectedOption?.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={opt.disabled}
                onClick={() => handleSelect(opt)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                  isSelected
                    ? 'bg-[var(--primary-soft)] font-semibold text-[var(--primary)]'
                    : 'text-[var(--text)] hover:bg-[var(--primary-soft)]/70'
                )}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] transition-all focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/25',
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm',
        className
      )}
      {...props}
    />
  );
}

type BadgeVariant = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';

export function Badge({
  className,
  variant = 'default',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  const variants: Record<BadgeVariant, string> = {
    default: 'bg-[var(--surface-alt)] text-[var(--text)] border-[var(--border)]',
    primary: 'bg-[var(--primary)]/15 text-[var(--primary)] border-[var(--primary)]/30',
    secondary: 'bg-[var(--secondary)]/15 text-[var(--secondary)] border-[var(--secondary)]/30',
    success: 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success)]/30',
    warning: 'bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning)]/30',
    danger: 'bg-[var(--danger-bg)] text-[var(--danger)] border-[var(--danger)]/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-xl bg-[var(--surface-alt)]', className)}
    />
  );
}
