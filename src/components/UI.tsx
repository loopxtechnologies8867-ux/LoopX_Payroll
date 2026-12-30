import React from 'react';
import { X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useLoopX } from '../store/LoopXContext';

export function KpiCard({
  label,
  value,
  subtext,
  icon,
  iconTone = 'neutral',
  valueTone = 'default',
  valueSize = 'display',
}: {
  label: string;
  value: string | number;
  subtext: string;
  icon: React.ReactNode;
  iconTone?: 'neutral' | 'secondary' | 'warning' | 'success';
  valueTone?: 'default' | 'success';
  valueSize?: 'display' | 'headline' | 'title';
}) {
  const iconToneClass =
    iconTone === 'secondary'
      ? 'bg-light-secondary-container text-light-on-secondary-container'
      : iconTone === 'warning'
        ? 'bg-warning-container text-on-warning-container'
        : iconTone === 'success'
          ? 'bg-success-container text-on-success-container'
          : 'bg-light-surface-container-low text-light-primary';

  const valueClass =
    valueSize === 'display'
      ? 'font-display text-display-md-mobile lg:text-display-md tabular-nums'
      : valueSize === 'title'
        ? 'font-title text-title-md'
        : 'font-headline text-headline-lg tabular-nums';

  const colorClass = valueTone === 'success' ? 'text-success' : 'text-light-on-surface';

  return (
    <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col justify-between gap-4">
      <header className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-light-on-surface-variant">{label}</span>
        <span className={`w-9 h-9 rounded inline-flex items-center justify-center shrink-0 ${iconToneClass}`}>
          {icon}
        </span>
      </header>
      <div className="flex flex-col gap-1">
        <p className={`${valueClass} ${colorClass}`}>{value}</p>
        <p className="font-body text-body-sm text-light-on-surface-variant">{subtext}</p>
      </div>
    </article>
  );
}

export function StatusBadge({
  tone,
  label,
}: {
  tone: 'success' | 'warning' | 'error' | 'neutral';
  label: string;
}) {
  const classes =
    tone === 'success'
      ? 'bg-success-container text-on-success-container'
      : tone === 'warning'
        ? 'bg-warning-container text-on-warning-container'
        : tone === 'error'
          ? 'bg-light-error-container text-light-on-error-container'
          : 'bg-light-surface-container text-light-on-surface-variant';

  return (
    <span
      role="status"
      className={`inline-flex items-center px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 ${classes}`}
    >
      <span className="font-label text-label-sm">{label}</span>
    </span>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-xl overflow-hidden max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-light-outline-variant flex items-start justify-between gap-4">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">{title}</h2>
            {subtitle && (
              <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useLoopX();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-lg text-light-on-surface"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
          ) : toast.tone === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-brand-navy shrink-0 mt-0.5" />
          )}
          <p className="font-body text-body-sm flex-1">{toast.text}</p>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss message"
            className="text-light-on-surface-variant hover:text-light-on-surface"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
