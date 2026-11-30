import {
  forwardRef,
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-white hover:bg-rail border-ink',
  secondary: 'bg-panel text-ink hover:bg-canvas border-line',
  ghost: 'bg-transparent text-white hover:bg-white/10 border-white/30',
  danger: 'bg-white text-red-700 hover:bg-red-50 border-red-200',
};

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_VARIANTS[variant]} ${className}`}
    >
      {loading ? <span aria-hidden="true">◌</span> : null}
      {children}
    </button>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = '', ...props }, ref) {
    return <input {...props} ref={ref} className={`field-input ${className}`} />;
  },
);

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className = '', ...props }, ref) {
  return <select {...props} ref={ref} className={`field-input ${className}`} />;
});

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, error, children }: FieldProps) {
  return (
    <div>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={`${htmlFor}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type AlertTone = 'error' | 'warning' | 'info';

const ALERT_TONES: Record<AlertTone, { wrapper: string; icon: string }> = {
  error: { wrapper: 'border-red-200 bg-red-50 text-red-800', icon: '⛔' },
  warning: { wrapper: 'border-amber-300 bg-amber-50 text-amber-900', icon: '⚠' },
  info: { wrapper: 'border-teal-200 bg-teal-50 text-teal-900', icon: '✓' },
};

interface AlertProps {
  role?: 'alert' | 'status';
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
}

export function Alert({ role = 'alert', tone = 'error', title, children }: AlertProps) {
  const config = ALERT_TONES[tone];
  return (
    <div className={`flex gap-3 rounded-lg border px-4 py-3 text-sm ${config.wrapper}`} role={role}>
      <span aria-hidden="true" className="text-base leading-5">
        {config.icon}
      </span>
      <div className="space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children}
      </div>
    </div>
  );
}

interface StatusBadgeProps {
  status: string;
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Ativo',
  ARCHIVED: 'Arquivado',
  INACTIVE: 'Inativo',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const active = status === 'ACTIVE';
  const icon = active ? '✓' : status === 'ARCHIVED' ? '▣' : '⊘';
  const classes = active
    ? 'border-teal-200 bg-teal-50 text-teal-800'
    : 'border-slate-300 bg-slate-100 text-slate-700';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold ${classes}`}
    >
      <span aria-hidden="true">{icon}</span>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export function Timestamp({ value }: { value: string }) {
  const date = new Date(value);
  const label = Number.isNaN(date.getTime()) ? value : TIMESTAMP_FORMATTER.format(date);

  return (
    <time className="block text-xs text-muted" dateTime={value}>
      {label}
    </time>
  );
}

interface PageHeadingProps {
  children: ReactNode;
  description?: string;
}

export function PageHeading({ children, description }: PageHeadingProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="mb-6">
      <h1
        className="font-display text-3xl font-semibold tracking-tight text-ink focus:outline-none"
        ref={headingRef}
        tabIndex={-1}
      >
        {children}
      </h1>
      {description ? <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p> : null}
    </div>
  );
}
