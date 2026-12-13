import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SHARP_EASE } from '../../utils/motion.js';
import { useSmoothScroll } from '../motion/SmoothScrollProvider.jsx';

export function BackToTopButton() {
  const { scrollTo } = useSmoothScroll();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > 520);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          key="back-to-top"
          type="button"
          initial={{ opacity: 0, y: 14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.94 }}
          transition={{ duration: 0.24, ease: SHARP_EASE }}
          onClick={() => scrollTo(0)}
          aria-label="Back to top"
          title="Back to top"
          className="group fixed right-4 bottom-5 z-30 inline-flex h-11 items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 px-3.5 text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase shadow-lg backdrop-blur-md transition-colors duration-200 hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] sm:right-7 sm:bottom-7 cursor-pointer"
        >
          <ArrowUp
            className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
          <span className="hidden sm:inline font-mono text-[11px]">Top</span>
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
