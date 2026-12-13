export function SectionHeader({ eyebrow, title, description, action, className = '' }) {
  return (
    <div
      className={`flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-6 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <div className="max-w-2xl space-y-2">
        {eyebrow ? (
          <p className="font-mono text-xs tracking-wide text-[var(--text-muted)]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {title}
        </h2>
        {description ? (
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
