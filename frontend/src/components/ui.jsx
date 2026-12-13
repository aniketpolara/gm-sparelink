import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Package, X } from 'lucide-react';
import { cn } from '../utils/format';

export const TAGLINE = 'Water Jet Loom Textile Parts Supplier';

export function Logo({ size = 36, withText = true, light = false, sub = TAGLINE }) {
  return (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <img src="/logo.png" alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0" />
      {withText && (
        <span className="flex flex-col leading-none min-w-0">
          <span className={cn('font-display font-extrabold tracking-tight text-[15px] truncate', light ? 'text-white' : 'text-slate-900')}>
            GM <span className="text-brand-gradient">SPARE LINK</span>
          </span>
          {sub && <span className={cn('text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.06em] sm:tracking-[0.1em] leading-tight mt-1', light ? 'text-slate-400' : 'text-slate-500')}>{sub}</span>}
        </span>
      )}
    </span>
  );
}

export const Spinner = ({ className }) => <Loader2 className={cn('animate-spin text-brand-600', className || 'size-6')} />;

export const PageLoader = () => (
  <div className="flex items-center justify-center py-24"><Spinner className="size-8" /></div>
);

export function Toggle({ checked, onChange, disabled, label, size = 'md' }) {
  const sm = size === 'sm';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-50 disabled:cursor-wait',
        sm ? 'h-5 w-9' : 'h-6 w-11',
        checked ? 'bg-brand-600' : 'bg-slate-300'
      )}
    >
      <span className={cn('absolute top-0.5 left-0.5 rounded-full bg-white shadow transition-transform', sm ? 'size-4' : 'size-5', checked && (sm ? 'translate-x-4' : 'translate-x-5'))} />
    </button>
  );
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cn('relative bg-white w-full rounded-t-2xl sm:rounded-2xl shadow-lift max-h-[92dvh] flex flex-col', size === 'lg' ? 'sm:max-w-2xl' : size === 'sm' ? 'sm:max-w-md' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold">{title}</h3>
          <button onClick={onClose} className="icon-btn -mr-2" aria-label="Close"><X className="size-5" /></button>
        </div>
        <div className="px-5 py-5 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', danger = true, busy, onConfirm, onCancel }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={cn('btn', danger ? 'btn-danger' : 'btn-primary')} onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />} {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
    </Modal>
  );
}

export function Pagination({ page, pages, total, onChange, label = 'items' }) {
  if (!total) return null;
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-slate-500">
      <span>{total} {label}</span>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <button className="icon-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft className="size-4" /></button>
          <span className="px-2 tabular-nums text-slate-700">{page} / {pages}</span>
          <button className="icon-btn" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight className="size-4" /></button>
        </div>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Package, title, message, action }) {
  return (
    <div className="flex flex-col items-center text-center py-16 px-6">
      <div className="size-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4"><Icon className="size-7" /></div>
      <h3 className="text-base font-bold">{title}</h3>
      {message && <p className="mt-1 text-sm text-slate-500 max-w-sm">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export const StatusBadge = ({ status }) => {
  const map = { active: 'badge-green', inactive: 'badge-gray', expired: 'badge-amber' };
  return <span className={cn('badge capitalize', map[status] || 'badge-gray')}><span className="size-1.5 rounded-full bg-current" />{status}</span>;
};

export function Thumb({ src, alt = '', className }) {
  return src ? (
    <img src={src} alt={alt} loading="lazy" className={cn('object-cover bg-slate-100', className)} />
  ) : (
    <div className={cn('flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400', className)}>
      <Package className="size-1/3 max-w-8 max-h-8" strokeWidth={1.5} />
    </div>
  );
}

export const ErrorBox = ({ error, onRetry }) => (
  <div className="card p-6 text-center">
    <p className="text-sm text-red-600">{error?.message || 'Something went wrong'}</p>
    {onRetry && <button className="btn btn-secondary btn-sm mt-3" onClick={onRetry}>Try again</button>}
  </div>
);
