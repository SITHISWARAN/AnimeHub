import { useInView } from '../../hooks/useInView.js';

export function Reveal({
  children,
  delayMs = 0,
  variant = 'up',
  className = '',
  threshold = 0.1,
}) {
  const { ref, inView } = useInView({ threshold });
  const baseClass = variant === 'scale' ? 'ah-reveal-scale' : 'ah-reveal';

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { '--reveal-delay': `${delayMs}ms` } : undefined}
      className={`${baseClass} ${inView ? 'ah-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
