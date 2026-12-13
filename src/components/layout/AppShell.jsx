import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, useScroll, useSpring } from 'motion/react';
import { CINEMA_EASE, prefersReducedMotion } from '../../utils/motion.js';
import { IntroCurtain } from '../motion/IntroCurtain.jsx';
import { useSmoothScroll } from '../motion/SmoothScrollProvider.jsx';
import { BackToTopButton } from './BackToTopButton.jsx';
import { Footer } from './Footer.jsx';
import { Header } from './Header.jsx';

export function AppShell() {
  const { pathname } = useLocation();
  const { scrollTo } = useSmoothScroll();
  const [initialPath] = useState(pathname);
  const [hasNavigated, setHasNavigated] = useState(false);
  const reducedMotion = prefersReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (pathname !== initialPath && !hasNavigated) {
      let active = true;
      Promise.resolve().then(() => {
        if (active) {
          setHasNavigated(true);
        }
      });
      return () => {
        active = false;
      };
    }
    return undefined;
  }, [pathname, initialPath, hasNavigated]);

  useEffect(() => {
    scrollTo(0, { immediate: true });
  }, [pathname, scrollTo]);

  const showRouteWipe = hasNavigated || pathname !== initialPath;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <IntroCurtain />

      {/* Subtle GPU-composited scroll progress indicator along top edge */}
      {!reducedMotion ? (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothScrollProgress, transformOrigin: '0% 50%' }}
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-[#e11d2e]/85 will-change-transform"
        />
      ) : null}

      {/* Brief top crimson cinema wipe hairline on subsequent route navigations */}
      {showRouteWipe && !reducedMotion ? (
        <motion.div
          key={`wipe-${pathname}`}
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 1, transformOrigin: 'left center' }}
          animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
          transition={{ duration: 0.42, times: [0, 0.55, 1], ease: CINEMA_EASE }}
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-[#e11d2e]"
        />
      ) : null}

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--accent-ink)]"
      >
        Skip to main content
      </a>

      <Header />

      <main id="main-content" className="flex-1">
        <motion.div
          key={pathname}
          initial={showRouteWipe && !reducedMotion ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: CINEMA_EASE }}
        >
          <Outlet />
        </motion.div>
      </main>

      <Footer />
      <BackToTopButton />
    </div>
  );
}

