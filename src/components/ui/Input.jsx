import { useId } from 'react';

export function Input({
  label,
  id,
  error,
  helperText,
  className = '',
  inputClassName = '',
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const descriptionId = error || helperText ? `${fieldId}-desc` : undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label ? (
        <label
          htmlFor={fieldId}
          className="text-sm font-medium text-[var(--text-primary)]"
        >
          {label}
        </label>
      ) : null}
      <input
        id={fieldId}
        aria-invalid={Boolean(error)}
        aria-describedby={descriptionId}
        className={`min-h-11 w-full bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border transition-colors duration-150 ${
          error
            ? 'border-[var(--accent)]'
            : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)] focus:border-[var(--text-primary)]'
        } ${inputClassName}`}
        {...props}
      />
      {error ? (
        <p id={descriptionId} role="alert" className="text-xs text-[var(--accent)]">
          {error}
        </p>
      ) : helperText ? (
        <p id={descriptionId} className="text-xs text-[var(--text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
