import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react';

interface SocialStateProps {
  variant: 'loading' | 'empty' | 'error';
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function SocialState({ variant, title, description, actionLabel, onAction, compact = false }: SocialStateProps) {
  if (variant === 'loading') {
    return <div className={`rounded-2xl bg-surface-subtle p-4 ${compact ? 'space-y-2' : 'space-y-3'}`} role="status" aria-live="polite" aria-label={title}>
      <div className="flex items-center gap-2"><LoaderCircle className="h-4 w-4 animate-spin text-feather-green"/><span className="text-xs font-bold text-on-surface-muted">{title}</span></div>
      {!compact && <div className="space-y-2" aria-hidden="true"><div className="h-3 w-2/3 animate-pulse rounded-full bg-border-subtle"/><div className="h-3 w-1/2 animate-pulse rounded-full bg-border-subtle"/></div>}
    </div>;
  }
  const isError = variant === 'error';
  return <div className={`rounded-2xl border-2 p-4 text-center ${isError ? 'border-cardinal-red/30 bg-cardinal-red-tint/30' : 'border-border-subtle bg-surface-subtle'}`} role={isError ? 'alert' : 'status'}>
    <span className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl ${isError ? 'bg-cardinal-red-tint text-cardinal-red-text' : 'bg-surface text-on-surface-muted'}`}>{isError ? <AlertCircle className="h-5 w-5"/> : <Inbox className="h-5 w-5"/>}</span>
    <p className="mt-2 text-sm font-extrabold text-on-surface">{title}</p>
    {description && <p className="mt-1 text-xs font-semibold leading-5 text-on-surface-muted">{description}</p>}
    {actionLabel && onAction && <button type="button" onClick={onAction} className="mt-3 min-h-10 rounded-xl bg-feather-green-fill px-4 text-xs font-extrabold text-white">{actionLabel}</button>}
  </div>;
}
