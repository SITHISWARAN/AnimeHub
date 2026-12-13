import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { MAGNETIC_SPRING, prefersReducedMotion, supportsFinePointer } from '../../utils/motion.js';

export function MagneticButton({
  to,
  href,
  onClick,
  type = 'button',
  variant = 'primary',
  strength = 0.24,
  className = '',
  children,
  ...props
}) {
  const wrapperRef = useRef(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, MAGNETIC_SPRING);
  const y = useSpring(rawY, MAGNETIC_SPRING);

  const handlePointerMove = (event) => {
    if (prefersReducedMotion() || !supportsFinePointer() || !wrapperRef.current) {
      return;
    }
    const rect = wrapperRef.current.getBoundingClientRect();
    rawX.set((event.clientX - (rect.left + rect.width / 2)) * strength);
    rawY.set((event.clientY - (rect.top + rect.height / 2)) * strength);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const variantStyles = {
    primary:
      'ah-btn-sheen border border-[#e11d2e] bg-[#e11d2e] text-white hover:bg-[#f42f40] hover:shadow-[0_14px_34px_-10px_rgba(225,29,46,0.55)]',
    glass:
      'ah-btn-sheen border border-white/30 bg-white/[0.06] text-white backdrop-blur-md hover:border-[#e11d2e]/85 hover:bg-white/[0.12]',
    outline:
      'border border-[var(--border-strong)] bg-transparent text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]',
  };

  const baseClass =
    'group relative inline-flex min-h-12 items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold tracking-wide whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-200 cursor-pointer';
  const combinedClass = `${baseClass} ${variantStyles[variant] || variantStyles.primary} ${className}`;

  const cornerAccents = (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -left-px h-2 w-2 border-t-2 border-l-2 border-white/0 transition-colors duration-200 group-hover:border-white/80"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-px -bottom-px h-2 w-2 border-r-2 border-b-2 border-white/0 transition-colors duration-200 group-hover:border-white/80"
      />
    </>
  );

  let control;
  if (to) {
    control = (
      <Link to={to} className={combinedClass} {...props}>
        {cornerAccents}
        {children}
      </Link>
    );
  } else if (href) {
    control = (
      <a href={href} className={combinedClass} {...props}>
        {cornerAccents}
        {children}
      </a>
    );
  } else {
    control = (
      <button type={type} onClick={onClick} className={combinedClass} {...props}>
        {cornerAccents}
        {children}
      </button>
    );
  }

  return (
    <motion.div
      ref={wrapperRef}
      style={{ x, y }}
      whileTap={{ scale: 0.97 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="inline-block will-change-transform"
    >
      {control}
    </motion.div>
  );
}
