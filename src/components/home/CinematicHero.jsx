import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Pause,
  Play,
  ShoppingBag,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { CINEMA_EASE, prefersReducedMotion, supportsFinePointer } from '../../utils/motion.js';
import { Container } from '../ui/index.js';
import { MagneticButton } from '../ui/MagneticButton.jsx';
import { AtmosphericCanvas } from './AtmosphericCanvas.jsx';

const SCENE_DURATION_MS = 4000;
const TRANSITION_DURATION_MS = 750;
const TRANSITION_DURATION_SEC = TRANSITION_DURATION_MS / 1000;

/**
 * Six vibrant iconic anime-universe tribute showcase scenes with scene-specific
 * color grading, luminous mix-blend-screen atmospheric lighting, localized
 * text-only contrast scrims, and character-to-environment rim-light integration.
 */
const HERO_SCENES = [
  {
    id: 'dragon-ball',
    malId: 813,
    franchiseLabel: 'DRAGON BALL Z',
    actStamp: '宇宙最強 · GOLDEN & BLUE KI',
    jpVertical: 'ドラゴンボールZ・超サイヤ人',
    headlineLine1: 'DRAGON',
    headlineLine2: 'BALL Z.',
    tagline:
      'Golden and electric-blue ki erupts across jagged cosmic canyons — explore iconic shonen legends, reviews, and studio collectibles.',
    bgUrl: '/images/hero/world-01-dbz.webp',
    bgAlt: 'Vibrant golden and electric-blue lightning storm illuminating a sunlit rocky anime canyon',
    bgFilter: 'contrast(1.08) saturate(1.22) brightness(1.06)',
    charUrl: '/images/hero/char-01-dbz.webp',
    charAlt: 'Golden-haired and electric-blue-haired shonen martial arts warrior duo tribute art',
    charWideMobile: true,
    charPositionClass: 'justify-center lg:justify-end lg:pr-[3vw]',
    charSizeClass: 'h-[52vh] sm:h-[64vh] lg:h-[78vh] xl:h-[84vh]',
    charFilter:
      'contrast(1.05) saturate(1.12) brightness(1.04) drop-shadow(-10px -6px 26px rgba(251,191,36,0.56)) drop-shadow(10px -4px 28px rgba(56,189,248,0.58)) drop-shadow(0 24px 36px rgba(8,10,20,0.65))',
    charAura:
      'radial-gradient(ellipse 42% 58% at 62% 62%, rgba(251, 191, 36, 0.42) 0%, rgba(245, 158, 11, 0.16) 46%, transparent 74%), radial-gradient(ellipse 40% 58% at 84% 58%, rgba(56, 189, 248, 0.44) 0%, rgba(14, 165, 233, 0.16) 46%, transparent 74%)',
    align: 'left',
    atmosphere: 'ki-energy',
    accentColor: '#f59e0b',
    accentBadgeClass: 'text-[#fde047]',
    skyGlow:
      'radial-gradient(ellipse 52% 48% at 54% 20%, rgba(253, 224, 71, 0.36) 0%, transparent 72%), radial-gradient(ellipse 50% 48% at 76% 24%, rgba(56, 189, 248, 0.4) 0%, transparent 72%)',
    colorWash:
      'linear-gradient(125deg, rgba(245, 158, 11, 0.2) 0%, transparent 48%, rgba(14, 165, 233, 0.26) 100%)',
    headlineScrim:
      'radial-gradient(ellipse 46% 42% at 24% 28%, rgba(6, 8, 16, 0.46) 0%, rgba(6, 8, 16, 0.18) 54%, transparent 100%)',
  },
  {
    id: 'demon-slayer',
    malId: 38000,
    franchiseLabel: 'DEMON SLAYER',
    actStamp: '鬼滅の刃 · WATER & FLAME',
    jpVertical: '鬼滅の刃・水と炎ノ呼吸',
    headlineLine1: 'DEMON',
    headlineLine2: 'SLAYER.',
    tagline:
      'Glowing wisteria valleys, rushing turquoise waterfalls, and crimson autumn flames — discover Japan’s modern animation masterpieces.',
    bgUrl: '/images/hero/world-02-ds.webp',
    bgAlt: 'Vibrant Japanese mountain valley with glowing lavender wisteria, turquoise waterfalls, and sunset maples',
    bgFilter: 'contrast(1.07) saturate(1.2) brightness(1.07)',
    charUrl: '/images/hero/char-02-ds.webp',
    charAlt: 'Emerald checkered-haori anime swordsman with katana tribute art',
    charPositionClass: 'justify-center lg:justify-end lg:pr-[7vw]',
    charSizeClass: 'h-[58vh] sm:h-[70vh] lg:h-[82vh] xl:h-[86vh]',
    charFilter:
      'contrast(1.04) saturate(1.1) brightness(1.03) drop-shadow(-8px 0 24px rgba(45,212,191,0.48)) drop-shadow(8px -6px 24px rgba(249,115,22,0.46)) drop-shadow(0 22px 34px rgba(10,12,18,0.62))',
    charAura:
      'radial-gradient(ellipse 38% 54% at 72% 66%, rgba(45, 212, 191, 0.38) 0%, transparent 72%), radial-gradient(ellipse 36% 48% at 84% 52%, rgba(249, 115, 22, 0.34) 0%, transparent 72%)',
    align: 'left',
    atmosphere: 'flame-petals',
    accentColor: '#10b981',
    accentBadgeClass: 'text-[#6ee7b7]',
    skyGlow:
      'radial-gradient(ellipse 46% 40% at 62% 28%, rgba(251, 146, 60, 0.34) 0%, transparent 74%), radial-gradient(ellipse 42% 36% at 46% 82%, rgba(45, 212, 191, 0.28) 0%, transparent 72%), radial-gradient(ellipse 38% 42% at 18% 36%, rgba(192, 132, 252, 0.22) 0%, transparent 74%)',
    colorWash:
      'linear-gradient(135deg, rgba(168, 85, 247, 0.14) 0%, rgba(20, 184, 166, 0.18) 52%, rgba(249, 115, 22, 0.22) 100%)',
    headlineScrim:
      'radial-gradient(ellipse 46% 42% at 24% 28%, rgba(8, 8, 18, 0.44) 0%, rgba(8, 8, 18, 0.16) 54%, transparent 100%)',
  },
  {
    id: 'one-piece',
    malId: 21,
    franchiseLabel: 'ONE PIECE',
    actStamp: 'ワンピース · GRAND LINE HORIZON',
    jpVertical: 'ワンピース・大海賊時代',
    headlineLine1: 'ONE',
    headlineLine2: 'PIECE.',
    tagline:
      'Sparkling turquoise oceans, towering sunlit clouds, and boundless island horizons — set sail through anime discovery and collector editions.',
    bgUrl: '/images/hero/world-03-op.webp',
    bgAlt: 'Dazzling turquoise tropical anime ocean with emerald waterfall islands and pirate galleon under bright sun',
    bgFilter: 'contrast(1.06) saturate(1.18) brightness(1.04)',
    charUrl: '/images/hero/char-03-op.webp',
    charAlt: 'Straw-hat red-vest anime pirate captain tribute art',
    charPositionClass: 'justify-center lg:justify-start lg:pl-[8vw]',
    charSizeClass: 'h-[58vh] sm:h-[70vh] lg:h-[82vh] xl:h-[86vh]',
    charFilter:
      'contrast(1.04) saturate(1.12) brightness(1.05) drop-shadow(8px -8px 24px rgba(254,240,138,0.52)) drop-shadow(-6px 6px 22px rgba(14,165,233,0.42)) drop-shadow(0 20px 30px rgba(6,24,44,0.52))',
    charAura:
      'radial-gradient(ellipse 38% 52% at 26% 52%, rgba(254, 240, 138, 0.36) 0%, rgba(56, 189, 248, 0.2) 52%, transparent 76%)',
    align: 'right',
    atmosphere: 'ocean-wind',
    accentColor: '#0ea5e9',
    accentBadgeClass: 'text-[#fde047]',
    skyGlow:
      'linear-gradient(218deg, rgba(254, 249, 195, 0.34) 0%, rgba(254, 240, 138, 0.14) 34%, transparent 64%), radial-gradient(ellipse 56% 32% at 54% 78%, rgba(254, 240, 138, 0.28) 0%, transparent 74%)',
    colorWash:
      'linear-gradient(180deg, rgba(56, 189, 248, 0.14) 0%, rgba(253, 224, 71, 0.16) 58%, rgba(6, 182, 212, 0.22) 100%)',
    headlineScrim:
      'radial-gradient(ellipse 46% 42% at 76% 28%, rgba(6, 22, 44, 0.44) 0%, rgba(6, 22, 44, 0.16) 54%, transparent 100%)',
  },
  {
    id: 'attack-on-titan',
    malId: 16498,
    franchiseLabel: 'ATTACK ON TITAN',
    actStamp: '進撃の巨人 · BEYOND THE WALLS',
    jpVertical: '進撃の巨人・壁外調査',
    headlineLine1: 'ATTACK',
    headlineLine2: 'ON TITAN.',
    tagline:
      'Soaring stone citadels bathed in burning golden sunset and rising embers — dive into epic storytelling, genres, and community scores.',
    bgUrl: '/images/hero/world-04-aot.webp',
    bgAlt: 'Monumental medieval walled mountain city bathed in glowing golden-orange sunset clouds and ember mist',
    bgFilter: 'contrast(1.08) saturate(1.24) brightness(1.09)',
    charUrl: '/images/hero/char-04-aot.webp',
    charAlt: 'Olive-cloak dual-blade anime scout soldier tribute art',
    charPositionClass: 'justify-center lg:justify-end lg:pr-[6vw]',
    charSizeClass: 'h-[58vh] sm:h-[70vh] lg:h-[82vh] xl:h-[86vh]',
    charFilter:
      'contrast(1.05) saturate(1.08) brightness(1.05) sepia(0.08) drop-shadow(0 -8px 26px rgba(251,146,60,0.58)) drop-shadow(10px 4px 24px rgba(253,224,71,0.34)) drop-shadow(0 24px 36px rgba(18,10,6,0.65))',
    charAura:
      'radial-gradient(ellipse 44% 56% at 74% 52%, rgba(253, 186, 116, 0.4) 0%, rgba(249, 115, 22, 0.22) 48%, transparent 76%)',
    align: 'left',
    atmosphere: 'sunset-embers',
    accentColor: '#ea580c',
    accentBadgeClass: 'text-[#fdba74]',
    skyGlow:
      'radial-gradient(ellipse 56% 48% at 68% 30%, rgba(253, 186, 116, 0.44) 0%, rgba(249, 115, 22, 0.24) 44%, transparent 76%)',
    colorWash:
      'linear-gradient(115deg, rgba(234, 88, 12, 0.16) 0%, rgba(251, 191, 36, 0.24) 58%, rgba(220, 38, 38, 0.14) 100%)',
    headlineScrim:
      'radial-gradient(ellipse 46% 42% at 24% 28%, rgba(14, 9, 6, 0.46) 0%, rgba(14, 9, 6, 0.18) 54%, transparent 100%)',
  },
  {
    id: 'jujutsu-kaisen',
    malId: 40748,
    franchiseLabel: 'JUJUTSU KAISEN',
    actStamp: '呪術廻戦 · INFINITE DOMAIN',
    jpVertical: '呪術廻戦・領域展開',
    headlineLine1: 'JUJUTSU',
    headlineLine2: 'KAISEN.',
    tagline:
      'Ultraviolet purple, electric sapphire, and crimson supernatural ribbons tear across neon Shibuya — explore modern dark-action cinema.',
    bgUrl: '/images/hero/world-05-jjk.webp',
    bgAlt: 'Nocturnal Shibuya skyline and glowing shrine gate wrapped in ultraviolet purple, electric blue, and crimson ribbons',
    bgFilter: 'contrast(1.1) saturate(1.24) brightness(1.1)',
    charUrl: '/images/hero/char-05-jjk.webp',
    charAlt: 'White-haired blindfolded anime sorcerer channeling electric violet energy tribute art',
    charPositionClass: 'justify-center lg:justify-start lg:pl-[8vw]',
    charSizeClass: 'h-[58vh] sm:h-[70vh] lg:h-[82vh] xl:h-[86vh]',
    charFilter:
      'contrast(1.06) saturate(1.14) brightness(1.06) drop-shadow(-8px -6px 26px rgba(56,189,248,0.62)) drop-shadow(10px 0 28px rgba(168,85,247,0.62)) drop-shadow(0 22px 36px rgba(10,6,26,0.68))',
    charAura:
      'radial-gradient(ellipse 40% 56% at 26% 52%, rgba(168, 85, 247, 0.44) 0%, rgba(56, 189, 248, 0.28) 48%, transparent 76%)',
    align: 'right',
    atmosphere: 'cursed-energy',
    accentColor: '#a855f7',
    accentBadgeClass: 'text-[#d8b4fe]',
    skyGlow:
      'radial-gradient(ellipse 58% 50% at 62% 30%, rgba(168, 85, 247, 0.4) 0%, rgba(56, 189, 248, 0.28) 46%, rgba(244, 63, 94, 0.18) 70%, transparent 86%)',
    colorWash:
      'linear-gradient(140deg, rgba(56, 189, 248, 0.22) 0%, rgba(168, 85, 247, 0.24) 55%, rgba(244, 63, 94, 0.18) 100%)',
    headlineScrim:
      'radial-gradient(ellipse 46% 42% at 76% 28%, rgba(8, 6, 22, 0.46) 0%, rgba(8, 6, 22, 0.18) 54%, transparent 100%)',
  },
  {
    id: 'naruto-shippuden',
    malId: 1735,
    franchiseLabel: 'NARUTO SHIPPUDEN',
    actStamp: 'ナルト疾風伝 · WILL OF FIRE',
    jpVertical: 'ナルト疾風伝・木ノ葉隠れ',
    headlineLine1: 'NARUTO',
    headlineLine2: 'SHIPPUDEN.',
    tagline:
      'Blazing orange, radiant gold, and violet chakra illuminate sunset cliffside valleys — celebrate iconic rivalries and collector editions.',
    bgUrl: '/images/hero/world-06-naruto.webp',
    bgAlt: 'Golden-hour forested shinobi village surrounded by red-rock cliffs, waterfalls, and drifting autumn leaves',
    bgFilter: 'contrast(1.06) saturate(1.22) brightness(1.06)',
    charUrl: '/images/hero/char-06-naruto.webp',
    charAlt: 'Orange-clad blond ninja and white-and-violet rival shinobi duo tribute art',
    charWideMobile: true,
    charPositionClass: 'justify-center lg:justify-end lg:pr-[3vw]',
    charSizeClass: 'h-[52vh] sm:h-[64vh] lg:h-[78vh] xl:h-[84vh]',
    charFilter:
      'contrast(1.04) saturate(1.12) brightness(1.04) sepia(0.05) drop-shadow(-10px -4px 26px rgba(249,115,22,0.58)) drop-shadow(10px -4px 26px rgba(168,85,247,0.54)) drop-shadow(0 22px 34px rgba(16,8,6,0.62))',
    charAura:
      'radial-gradient(ellipse 38% 54% at 62% 62%, rgba(249, 115, 22, 0.4) 0%, transparent 74%), radial-gradient(ellipse 38% 54% at 84% 60%, rgba(168, 85, 247, 0.36) 0%, transparent 74%)',
    align: 'left',
    atmosphere: 'chakra-leaves',
    accentColor: '#f97316',
    accentBadgeClass: 'text-[#fde047]',
    skyGlow:
      'radial-gradient(ellipse 52% 46% at 40% 32%, rgba(253, 224, 71, 0.38) 0%, rgba(249, 115, 22, 0.26) 44%, rgba(168, 85, 247, 0.16) 72%, transparent 86%)',
    colorWash:
      'linear-gradient(120deg, rgba(249, 115, 22, 0.22) 0%, rgba(251, 191, 36, 0.18) 50%, rgba(168, 85, 247, 0.22) 100%)',
    headlineScrim:
      'radial-gradient(ellipse 46% 42% at 24% 28%, rgba(14, 8, 6, 0.44) 0%, rgba(14, 8, 6, 0.16) 54%, transparent 100%)',
  },
];

function MaskedLetterLine({
  text,
  baseDelay = 0.06,
  accentPeriod = false,
  shimmer = false,
  align = 'left',
  reducedMotion = false,
}) {
  const chars = Array.from(text);
  const justifyClass =
    align === 'right'
      ? 'justify-center lg:justify-end'
      : 'justify-center lg:justify-start';

  return (
    <span className={`inline-flex flex-wrap ${justifyClass}`}>
      {chars.map((char, idx) => {
        const isSpace = char === ' ';
        const isPeriod = accentPeriod && char === '.';
        if (isSpace) {
          return (
            <span key={`sp-${idx}`} className="inline-block w-[0.26em]">
              &nbsp;
            </span>
          );
        }
        return (
          <span key={`${char}-${idx}`} className="inline-block overflow-hidden py-[0.04em]">
            <motion.span
              initial={
                reducedMotion
                  ? { y: '0%', opacity: 1, filter: 'blur(0px)' }
                  : { y: '38%', opacity: 0, filter: 'blur(12px)' }
              }
              animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
              transition={
                reducedMotion
                  ? { duration: 0.01 }
                  : {
                      duration: 0.46,
                      delay: baseDelay + idx * 0.018,
                      ease: CINEMA_EASE,
                    }
              }
              className={`inline-block will-change-transform ${
                isPeriod
                  ? 'text-[#e11d2e]'
                  : shimmer
                    ? 'ah-crimson-shimmer'
                    : 'text-white'
              }`}
            >
              {char}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

const bgVariants = {
  enter: (dir) => ({
    opacity: 0,
    scale: 1.07,
    x: dir >= 0 ? 28 : -28,
    zIndex: 2,
  }),
  center: {
    opacity: 1,
    scale: 1,
    x: 0,
    zIndex: 2,
    transition: {
      duration: TRANSITION_DURATION_SEC,
      ease: CINEMA_EASE,
    },
  },
  exit: (dir) => ({
    // Outgoing artwork remains visible underneath at full opacity while incoming crossfades on top
    opacity: 1,
    scale: 1.045,
    x: dir >= 0 ? -22 : 22,
    zIndex: 1,
    transition: {
      duration: TRANSITION_DURATION_SEC,
      ease: CINEMA_EASE,
    },
  }),
};

const charVariants = {
  enter: (dir) => ({
    opacity: 0,
    x: dir >= 0 ? 32 : -32,
    y: 18,
    scale: 1.04,
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.72,
      delay: 0.04,
      ease: CINEMA_EASE,
    },
  },
  exit: (dir) => ({
    opacity: 0,
    x: dir >= 0 ? -28 : 28,
    scale: 0.96,
    filter: 'blur(5px)',
    transition: {
      duration: 0.56,
      ease: CINEMA_EASE,
    },
  }),
};

export function CinematicHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [cycleId, setCycleId] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());

  const heroRef = useRef(null);
  const isTransitioningRef = useRef(false);
  const transitionLockTimerRef = useRef(null);
  const preloadedRef = useRef(new Map());
  const remainingMsRef = useRef(SCENE_DURATION_MS);
  const lastCycleIdRef = useRef(0);
  const timerStartedAtRef = useRef(0);
  const touchStartRef = useRef(null);

  const activeScene = HERO_SCENES[activeIndex];
  const autoplayPaused = manualPaused || !isInView || !isTabVisible || reducedMotion;
  const isRightAligned = activeScene.align === 'right';

  // Sync reduced-motion media query dynamically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return undefined;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', handleChange);
    return () => mq.removeEventListener?.('change', handleChange);
  }, []);

  // Scroll-responsive multi-layer depth parallax via Motion useScroll (PRESERVED)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const skyScrollY = useTransform(scrollYProgress, [0, 1], ['0%', '10%']);
  const bgScrollY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const bgScrollScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.12]);
  const titleScrollY = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);
  const charScrollY = useTransform(scrollYProgress, [0, 1], ['0%', '-8%']);
  const lowerThirdOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);

  // Independent mouse-responsive parallax & flick/lighting interaction (PRESERVED EXACTLY)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 85, damping: 24, mass: 0.65 });
  const smoothY = useSpring(pointerY, { stiffness: 85, damping: 24, mass: 0.65 });

  const skyMouseX = useTransform(smoothX, [-0.5, 0.5], [10, -10]);
  const bgMouseX = useTransform(smoothX, [-0.5, 0.5], [22, -22]);
  const bgMouseY = useTransform(smoothY, [-0.5, 0.5], [12, -12]);
  const titleMouseX = useTransform(smoothX, [-0.5, 0.5], [14, -14]);
  const titleMouseY = useTransform(smoothY, [-0.5, 0.5], [8, -8]);
  const charMouseX = useTransform(smoothX, [-0.5, 0.5], [-38, 38]);
  const charMouseY = useTransform(smoothY, [-0.5, 0.5], [-14, 14]);

  const moveHeroWithPointer = (clientX, clientY) => {
    if (reducedMotion || !heroRef.current) {
      return;
    }
    const rect = heroRef.current.getBoundingClientRect();
    pointerX.set((clientX - rect.left) / rect.width - 0.5);
    pointerY.set((clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerMove = (event) => {
    if (!supportsFinePointer()) {
      return;
    }
    moveHeroWithPointer(event.clientX, event.clientY);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  // Pause autoplay automatically when hero scrolls offscreen or browser tab hides
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.12 }
    );
    observer.observe(el);

    const handleVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const ensureUrlDecoded = useCallback((url) => {
    if (typeof window === 'undefined' || !url) {
      return Promise.resolve();
    }
    const existing = preloadedRef.current.get(url);
    if (existing) {
      return existing;
    }

    const promise = new Promise((resolve) => {
      const img = new window.Image();
      img.decoding = 'async';
      const finish = () => resolve();
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(finish).catch(finish);
        } else {
          finish();
        }
      };
      img.onerror = finish;
      img.src = url;
    });

    preloadedRef.current.set(url, promise);
    return promise;
  }, []);

  // Preload upcoming next & previous scenes progressively so transitions never flash blank frames
  useEffect(() => {
    const nextIdx = (activeIndex + 1) % HERO_SCENES.length;
    const prevIdx = (activeIndex - 1 + HERO_SCENES.length) % HERO_SCENES.length;
    const targets = [HERO_SCENES[nextIdx], HERO_SCENES[prevIdx]];

    const timer = window.setTimeout(() => {
      targets.forEach((scene) => {
        ensureUrlDecoded(scene.bgUrl);
        ensureUrlDecoded(scene.charUrl);
      });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [activeIndex, ensureUrlDecoded]);

  useEffect(() => {
    return () => {
      if (transitionLockTimerRef.current) {
        window.clearTimeout(transitionLockTimerRef.current);
      }
    };
  }, []);

  // Unified guarded scene transition preventing rapid-click overlap & ensuring target artwork is decoded
  const navigateByStep = useCallback(
    (step) => {
      if (isTransitioningRef.current) {
        return;
      }

      const dir = step >= 0 ? 1 : -1;
      const nextIdx = (activeIndex + step + HERO_SCENES.length) % HERO_SCENES.length;
      const targetScene = HERO_SCENES[nextIdx];

      const commitTransition = () => {
        setDirection(dir);
        setActiveIndex(nextIdx);
        setCycleId((c) => c + 1);

        if (!reducedMotion) {
          isTransitioningRef.current = true;
          if (transitionLockTimerRef.current) {
            window.clearTimeout(transitionLockTimerRef.current);
          }
          transitionLockTimerRef.current = window.setTimeout(() => {
            isTransitioningRef.current = false;
          }, TRANSITION_DURATION_MS);
        }
      };

      // If target scene images are already cached, transition immediately; otherwise wait briefly for decode
      const bgReady = ensureUrlDecoded(targetScene.bgUrl);
      const charReady = ensureUrlDecoded(targetScene.charUrl);
      let settled = false;
      const finalize = () => {
        if (settled) {
          return;
        }
        settled = true;
        commitTransition();
      };

      const capTimer = window.setTimeout(finalize, 380);
      Promise.all([bgReady, charReady]).then(() => {
        window.clearTimeout(capTimer);
        finalize();
      });
    },
    [activeIndex, reducedMotion, ensureUrlDecoded]
  );

  // Seamless 4-second infinite autoplay synchronized with pause/resume & manual resets
  useEffect(() => {
    if (lastCycleIdRef.current !== cycleId) {
      lastCycleIdRef.current = cycleId;
      remainingMsRef.current = SCENE_DURATION_MS;
    }

    if (autoplayPaused) {
      return undefined;
    }

    const delay = Math.max(remainingMsRef.current, 120);
    timerStartedAtRef.current = performance.now();

    const timer = window.setTimeout(() => {
      remainingMsRef.current = SCENE_DURATION_MS;
      navigateByStep(1);
    }, delay);

    return () => {
      window.clearTimeout(timer);
      const elapsed = performance.now() - timerStartedAtRef.current;
      if (elapsed > 0 && elapsed < delay) {
        remainingMsRef.current = Math.max(delay - elapsed, 120);
      }
    };
  }, [activeIndex, cycleId, autoplayPaused, navigateByStep]);

  // Keyboard navigation (ArrowLeft / ArrowRight) while hero is in view
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!isInView || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) {
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigateByStep(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigateByStep(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInView, navigateByStep]);

  // Mobile horizontal swipe gestures without interfering with vertical scroll
  const handleTouchStart = (event) => {
    const touch = event.touches?.[0];
    if (!touch) {
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    moveHeroWithPointer(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (event) => {
    const touch = event.touches?.[0];
    if (!touch) {
      return;
    }
    moveHeroWithPointer(touch.clientX, touch.clientY);
  };

  const resetTouchInteraction = () => {
    touchStartRef.current = null;
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleTouchEnd = (event) => {
    const start = touchStartRef.current;
    const touch = event.changedTouches?.[0];
    resetTouchInteraction();
    if (!start || !touch) {
      return;
    }
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      navigateByStep(dx < 0 ? 1 : -1);
    }
  };

  return (
    <section
      ref={heroRef}
      aria-label="AnimeHub Iconic Anime Universe Showcase"
      aria-roledescription="carousel"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={resetTouchInteraction}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#06070b] text-white select-none"
    >
      {/* LAYER 1: Scene-Graded Vibrant Widescreen Anime Worlds with Seamless Crossfade */}
      <motion.div
        aria-hidden="true"
        style={{ x: bgMouseX, y: bgMouseY }}
        className="pointer-events-none absolute -inset-8 z-0 will-change-transform"
      >
        <motion.div
          style={{ y: bgScrollY, scale: bgScrollScale }}
          className="relative h-full w-full will-change-transform"
        >
          <AnimatePresence initial={false} mode="sync" custom={direction}>
            <motion.div
              key={`bg-${activeScene.id}`}
              custom={direction}
              variants={reducedMotion ? undefined : bgVariants}
              initial={reducedMotion ? false : 'enter'}
              animate={reducedMotion ? { opacity: 1 } : 'center'}
              exit={reducedMotion ? { opacity: 0, transition: { duration: 0.01 } } : 'exit'}
              className="absolute inset-0 will-change-transform"
            >
              <img
                src={activeScene.bgUrl}
                alt={activeScene.bgAlt}
                loading={activeIndex === 0 ? 'eager' : 'lazy'}
                fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
                decoding="async"
                style={{ filter: activeScene.bgFilter }}
                className="ah-ken-burns h-full w-full object-cover object-center opacity-100"
              />
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* LAYER 2A: Scene-Specific Soft-Light Color Harmony Grade (Rich Contrast, Zero Washout) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] mix-blend-soft-light">
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={`wash-${activeScene.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0.01 : TRANSITION_DURATION_SEC,
              ease: CINEMA_EASE,
            }}
            className="absolute inset-0"
            style={{ background: activeScene.colorWash }}
          />
        </AnimatePresence>
      </div>

      {/* LAYER 2B: Luminous Additive Atmospheric Sunlight & Energy Bloom (mix-blend-screen) */}
      <motion.div
        aria-hidden="true"
        style={{ x: skyMouseX, y: skyScrollY }}
        className="pointer-events-none absolute -inset-10 z-[3] mix-blend-screen will-change-transform"
      >
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={`glow-${activeScene.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0.01 : TRANSITION_DURATION_SEC,
              ease: CINEMA_EASE,
            }}
            className="absolute inset-0"
          >
            <div
              className="ah-ambient-light h-full w-full"
              style={{ background: activeScene.skyGlow }}
            />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* LOCALIZED Readability Scrims ONLY Behind Top Header & Headline Cluster (Zero Full-Screen Darkening) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5]">
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={`scrim-${activeScene.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0.01 : TRANSITION_DURATION_SEC,
              ease: CINEMA_EASE,
            }}
            className="absolute inset-0"
            style={{ background: activeScene.headlineScrim }}
          />
        </AnimatePresence>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-20 bg-gradient-to-b from-[#06070b]/52 via-[#06070b]/18 to-transparent"
      />

      {/* Vertical Japanese Series Stamp Accent */}
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={`jp-${activeScene.id}`}
          aria-hidden="true"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.34, ease: CINEMA_EASE }}
          className={`pointer-events-none absolute top-28 z-[12] hidden items-center gap-3 text-white/85 xl:flex ${
            isRightAligned ? 'left-6' : 'right-6'
          }`}
        >
          <span
            className="h-12 w-[2px]"
            style={{ backgroundColor: activeScene.accentColor }}
          />
          <span className="ah-vertical-jp font-mono text-[11px] font-medium tracking-[0.3em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            {activeScene.jpVertical}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* LAYER 3: OVERSIZED RESPONSIVE HEADLINE WITH STAGGERED BLUR-TO-SHARP TRANSITION */}
      <motion.div
        style={{ x: titleMouseX, y: titleMouseY }}
        className="relative z-[15] pt-24 sm:pt-28 lg:pt-32 will-change-transform"
      >
        <motion.div style={{ y: titleScrollY }}>
          <Container>
            <div className="grid">
              <AnimatePresence initial={false} mode="sync">
                <motion.div
                  key={`headline-block-${activeScene.id}`}
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 1 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0, transition: { duration: 0.01 } }
                      : {
                          opacity: 0,
                          y: -14,
                          filter: 'blur(8px)',
                          transition: { duration: 0.34, ease: CINEMA_EASE },
                        }
                  }
                  className={`col-start-1 row-start-1 flex flex-col ${
                    isRightAligned
                      ? 'items-center text-center lg:items-end lg:text-right'
                      : 'items-center text-center lg:items-start lg:text-left'
                  }`}
                >
                  {/* Franchise Eyebrow Stamp */}
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: -8, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{
                      duration: reducedMotion ? 0.01 : 0.44,
                      delay: reducedMotion ? 0 : 0.06,
                      ease: CINEMA_EASE,
                    }}
                    className="mb-3 inline-flex items-center gap-2.5 bg-[#06070b]/58 px-3.5 py-1.5 backdrop-blur-sm"
                  >
                    <span
                      className="h-[2px] w-6"
                      style={{ backgroundColor: activeScene.accentColor }}
                      aria-hidden="true"
                    />
                    <span
                      className={`font-mono text-[11px] font-semibold tracking-[0.24em] uppercase ${activeScene.accentBadgeClass}`}
                    >
                      {activeScene.actStamp}
                    </span>
                  </motion.div>

                  {/* Oversized Responsive Title with Preserved Shimmer & Staggered Blur-to-Sharp Reveal */}
                  <h1 className="font-display text-[clamp(2.65rem,6.2vw,6.25rem)] font-extrabold leading-[0.9] tracking-[-0.028em] uppercase drop-shadow-[0_8px_28px_rgba(0,0,0,0.82)]">
                    <span className="block">
                      <MaskedLetterLine
                        text={activeScene.headlineLine1}
                        baseDelay={0.08}
                        align={activeScene.align}
                        reducedMotion={reducedMotion}
                      />
                    </span>
                    <span className="block">
                      <MaskedLetterLine
                        text={activeScene.headlineLine2}
                        baseDelay={0.18}
                        accentPeriod
                        shimmer
                        align={activeScene.align}
                        reducedMotion={reducedMotion}
                      />
                    </span>
                  </h1>
                </motion.div>
              </AnimatePresence>
            </div>
          </Container>
        </motion.div>
      </motion.div>

      {/* LAYER 3.5: Scene-Specific Backlit Volumetric Character Aura (Environmental Light Wrap) */}
      <motion.div
        aria-hidden="true"
        style={{ x: charMouseX, y: charMouseY }}
        className="pointer-events-none absolute inset-0 z-[18] mix-blend-screen will-change-transform"
      >
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={`aura-${activeScene.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0.01 : TRANSITION_DURATION_SEC,
              ease: CINEMA_EASE,
            }}
            className="absolute inset-0"
          >
            <div
              className="ah-char-aura h-full w-full"
              style={{ background: activeScene.charAura }}
            />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* LAYER 4: TRANSPARENT FOREGROUND CHARACTERS WITH SCENE-MATCHED RIM LIGHT & COLOR TEMP */}
      <motion.div
        aria-hidden="true"
        style={{ x: charMouseX, y: charMouseY }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[20] will-change-transform"
      >
        <motion.div style={{ y: charScrollY }} className="relative h-full w-full will-change-transform">
          <div className="grid">
            <AnimatePresence initial={false} mode="sync" custom={direction}>
              <motion.div
                key={`char-${activeScene.id}`}
                custom={direction}
                variants={reducedMotion ? undefined : charVariants}
                initial={reducedMotion ? false : 'enter'}
                animate={reducedMotion ? { opacity: 1 } : 'center'}
                exit={reducedMotion ? { opacity: 0, transition: { duration: 0.01 } } : 'exit'}
                className={`col-start-1 row-start-1 flex items-end ${activeScene.charPositionClass} will-change-transform`}
              >
                <div className={reducedMotion ? '' : 'ah-char-mask-reveal'}>
                  <motion.img
                    src={activeScene.charUrl}
                    alt={activeScene.charAlt}
                    loading={activeIndex === 0 ? 'eager' : 'lazy'}
                    fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
                    decoding="async"
                    style={{ filter: activeScene.charFilter }}
                    animate={reducedMotion ? undefined : { y: [0, -6, 0] }}
                    transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut' }}
                   className={`${activeScene.charSizeClass} ah-hero-character ${activeScene.charWideMobile ? 'ah-hero-character-wide' : ''} w-auto object-contain object-bottom will-change-transform`}
                  />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>

      {/* LOCALIZED Lower-Corner Text Contrast Pockets + Sleek Seam Feather (Leaves Characters & Water Vivid) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[22]"
        style={{
          background:
            'radial-gradient(ellipse 52% 36% at 20% 96%, rgba(6, 7, 11, 0.72) 0%, rgba(6, 7, 11, 0.34) 56%, transparent 100%), radial-gradient(ellipse 30% 24% at 88% 96%, rgba(6, 7, 11, 0.54) 0%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[22] h-16 bg-gradient-to-t from-[#06070b]/84 via-[#06070b]/24 to-transparent"
      />

      {/* LAYER 5: Smoothly Crossfading Universe-Specific Atmospheric Particles */}
      <div className="pointer-events-none absolute inset-0 z-[25]">
        <AtmosphericCanvas mode={activeScene.atmosphere} />
      </div>

      {/* Dedicated Flexible Middle Gap Preventing Headline/Description Collision */}
      <div className="min-h-12 flex-1 sm:min-h-20" aria-hidden="true" />

      {/* LAYER 6: Lower-Third Copy, CTAs & Compact Bottom-Right Scene Navigation Controls */}
      <motion.div
        style={{ opacity: lowerThirdOpacity }}
        className="relative z-[30] pb-7 sm:pb-9"
      >
        <Container>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            {/* Left: Scene Tagline & Functional CTAs */}
            <div className="max-w-xl space-y-4">
              <div className="grid">
                <AnimatePresence initial={false} mode="sync">
                  <motion.p
                    key={`tagline-${activeScene.id}`}
                    initial={reducedMotion ? false : { opacity: 0, y: 12, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={
                      reducedMotion
                        ? { opacity: 0, transition: { duration: 0.01 } }
                        : {
                            opacity: 0,
                            y: -8,
                            filter: 'blur(4px)',
                            transition: { duration: 0.28, ease: CINEMA_EASE },
                          }
                    }
                    transition={{
                      duration: reducedMotion ? 0.01 : 0.48,
                      delay: reducedMotion ? 0 : 0.14,
                      ease: CINEMA_EASE,
                    }}
                    className="col-start-1 row-start-1 text-sm leading-relaxed font-medium text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-base lg:text-[17px]"
                  >
                    {activeScene.tagline}
                  </motion.p>
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <MagneticButton
                  to="/anime"
                  variant="primary"
                  className="min-h-[48px] px-6 text-sm sm:min-h-[52px] sm:px-7 sm:text-[15px]"
                >
                  <Compass className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span>Explore Anime</span>
                  <ArrowRight
                    className="h-[18px] w-[18px] transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </MagneticButton>

                <MagneticButton
                  to="/store"
                  variant="glass"
                  className="min-h-[48px] px-6 text-sm sm:min-h-[52px] sm:px-7 sm:text-[15px]"
                >
                  <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span>Browse Store</span>
                </MagneticButton>

                {/* Verified MyAnimeList ID link to real AnimeHub detail page */}
                <Link
                  to={`/anime/${activeScene.malId}`}
                  className="group inline-flex min-h-[48px] items-center gap-1.5 border border-white/25 bg-[#06070b]/60 px-4 py-2 text-xs font-semibold tracking-wider text-white/95 uppercase backdrop-blur-sm transition-colors hover:border-white hover:bg-white/15 hover:text-white sm:min-h-[52px]"
                >
                  <span>{activeScene.franchiseLabel} Details</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            {/* Bottom-Right: Minimal Translucent Prev / Pause / Next Controls + Compact Synchronized Progress */}
            <div className="flex flex-col items-start gap-2.5 self-stretch sm:items-end lg:self-end">
              <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
                <span className="font-mono text-[11px] tracking-[0.22em] text-white/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] tabular-nums uppercase">
                  {String(activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(HERO_SCENES.length).padStart(2, '0')}
                </span>

                <div className="flex items-center gap-1.5" role="group" aria-label="Hero scene controls">
                  <button
                    type="button"
                    onClick={() => navigateByStep(-1)}
                    aria-label="Previous anime scene"
                    title="Previous scene (Left arrow)"
                    className="group inline-flex h-10 w-10 items-center justify-center border border-white/25 bg-[#06070b]/55 text-white/90 backdrop-blur-md transition-all duration-200 hover:border-white/80 hover:bg-white/15 hover:text-white active:scale-95 cursor-pointer"
                  >
                    <ChevronLeft
                      className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => setManualPaused((p) => !p)}
                    aria-label={manualPaused ? 'Resume automatic showcase' : 'Pause automatic showcase'}
                    aria-pressed={manualPaused}
                    title={manualPaused ? 'Resume showcase' : 'Pause showcase'}
                    className="inline-flex h-10 w-10 items-center justify-center border border-white/25 bg-[#06070b]/55 text-white/85 backdrop-blur-md transition-all duration-200 hover:border-white/80 hover:bg-white/15 hover:text-white active:scale-95 cursor-pointer"
                  >
                    {manualPaused ? (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateByStep(1)}
                    aria-label="Next anime scene"
                    title="Next scene (Right arrow)"
                    className="group inline-flex h-10 w-10 items-center justify-center border border-white/25 bg-[#06070b]/55 text-white/90 backdrop-blur-md transition-all duration-200 hover:border-white/80 hover:bg-white/15 hover:text-white active:scale-95 cursor-pointer"
                  >
                    <ChevronRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {/* Compact Synchronized 6-Segment Animated Scene Progress Indicator */}
              <div
                aria-hidden="true"
                className="grid h-[3px] w-full grid-cols-6 gap-1.5 sm:w-48"
              >
                {HERO_SCENES.map((scene, idx) => {
                  const isCompleted = idx < activeIndex;
                  const isActive = idx === activeIndex;
                  return (
                    <div key={scene.id} className="h-full overflow-hidden bg-white/25">
                      {isCompleted ? (
                        <span
                          className="block h-full w-full"
                          style={{ backgroundColor: scene.accentColor, opacity: 0.78 }}
                        />
                      ) : isActive ? (
                        <span
                          key={`seg-${activeIndex}-${cycleId}`}
                          className={`ah-slide-progress block h-full w-full ${
                            autoplayPaused ? 'ah-slide-progress-paused' : ''
                          }`}
                          style={{
                            '--slide-duration': `${SCENE_DURATION_MS}ms`,
                            backgroundColor: scene.accentColor,
                          }}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Container>
      </motion.div>
    </section>
  );
}
