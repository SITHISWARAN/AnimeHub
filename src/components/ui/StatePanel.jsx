import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

const STATE_CONFIG = {
  loading: {
    icon: Loader2,
    iconClass: 'animate-spin text-[var(--text-muted)]',
    defaultTitle: 'Loading content',
  },
  empty: {
    icon: Inbox,
    iconClass: 'text-[var(--text-muted)]',
    defaultTitle: 'Nothing here yet',
  },
  error: {
    icon: AlertCircle,
    iconClass: 'text-[var(--accent)]',
    defaultTitle: 'Unable to load content',
  },
};

export function StatePanel({
  variant = 'empty',
  title,
  description,
  action,
  className = '',
}) {
  const config = STATE_CONFIG[variant] || STATE_CONFIG.empty;
  const Icon = config.icon;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex flex-col items-start gap-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 ${className}`}
    >
      <Icon className={`h-5 w-5 ${config.iconClass}`} aria-hidden="true" />
      <div className="max-w-xl space-y-1.5">
        <h3 className="text-lg font-semibold text-[var(--text-primary)]">
          {title || config.defaultTitle}
        </h3>
        {description ? (
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
