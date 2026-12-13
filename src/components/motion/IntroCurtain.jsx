import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CINEMA_EASE, prefersReducedMotion } from '../../utils/motion.js';

const INTRO_SESSION_KEY = 'animehub-cinema-intro-seen';

function shouldPlayIntro() {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return false;
  }
  if (window.matchMedia?.('(max-width: 767px)').matches) {
    return false;
  }
  if (window.location.pathname !== '/') {
    return false;
  }
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
  } catch {
    return false;
  }
}

/**
 * Brief (~0.45s) non-blocking crimson cinematic logo reveal on first session landing.
 * Never blocks clicks (pointer-events-none) and never replays across route navigations.
 */
export function IntroCurtain() {
  const [visible, setVisible] = useState(shouldPlayIntro);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 240);

    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="intro-curtain"
          aria-hidden="true"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ opacity: 0, transition: { duration: 0.18, ease: CINEMA_EASE } }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#06070b]"
        >
          {/* Crimson cinematic slash wipe */}
          <motion.div
            initial={{ scaleX: 0, originX: 0 }}
            animate={{
              scaleX: [0, 1, 1],
              originX: [0, 0, 1],
            }}
            transition={{ duration: 0.36, times: [0, 0.5, 1], ease: CINEMA_EASE }}
            className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#e11d2e] shadow-[0_0_24px_rgba(225,29,46,0.7)]"
          />

          {/* AnimeHub torii monogram & wordmark reveal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -10, transition: { duration: 0.14, ease: CINEMA_EASE } }}
            transition={{ duration: 0.24, ease: CINEMA_EASE }}
            className="relative z-10 flex flex-col items-center gap-3 bg-[#06070b] px-7 py-3"
          >
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7 text-white">
                <path
                  d="M3 6.5H21M5.5 10.5H18.5M8.5 6.5V19.5M15.5 6.5V19.5"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="square"
                />
                <rect x="10.75" y="3" width="2.5" height="2.5" fill="#e11d2e" />
              </svg>
              <span className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                AnimeHub
              </span>
            </div>
            <span className="font-mono text-[10px] tracking-[0.34em] text-[#e11d2e] uppercase">
              アニメハブ · TOKYO EDITION
            </span>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
