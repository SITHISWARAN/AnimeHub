import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CINEMA_EASE } from '../../utils/motion.js';
import { AnimeCard } from '../anime/AnimeCard.jsx';
import { AnimePoster } from '../anime/AnimePoster.jsx';
import { DragCarousel } from '../ui/DragCarousel.jsx';
import { Container } from '../ui/index.js';

const MARQUEE_ITEMS = [
  { jp: '季節の新作', en: 'CURRENT SEASON' },
  { jp: '人気ランキング', en: 'MOST POPULAR' },
  { jp: 'ジャンル図鑑', en: 'GENRE EXPLORER' },
  { jp: '東京収集庫', en: 'COLLECTOR BOUTIQUE' },
  { jp: '作品レビュー', en: 'COMMUNITY REVIEWS' },
];

function CinemaMarqueeStrip() {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div
      aria-hidden="true"
      className="ah-marquee-wrap overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3 select-none"
    >
      <div className="ah-marquee-track flex items-center gap-10">
        {repeated.map((item, idx) => (
          <div key={idx} className="flex items-center gap-4 whitespace-nowrap">
            <span className="font-mono text-[11px] font-medium text-[var(--accent)]">
              {item.jp}
            </span>
            <span className="font-display text-xs font-bold tracking-[0.22em] text-[var(--text-primary)]">
              {item.en}
            </span>
            <span className="h-1 w-1 rotate-45 bg-[var(--border-strong)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function AiringSpotlightCard({ anime }) {
  if (!anime) {
    return null;
  }

  const metaParts = [
    anime.type,
    anime.episodes ? `${anime.episodes} Episodes` : null,
    anime.score !== null && anime.score !== undefined ? `Score ${anime.score.toFixed(1)}` : null,
    anime.studios?.[0]?.name || null,
  ].filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.62, ease: CINEMA_EASE }}
    >
      <Link
        to={`/anime/${anime.id}`}
        className="group relative grid overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[border-color,box-shadow] duration-300 hover:border-[var(--accent)]/80 hover:shadow-[0_18px_40px_-22px_rgba(0,0,0,0.35)] md:grid-cols-12"
      >
        <div className="relative overflow-hidden border-b border-[var(--border-hairline)] md:col-span-4 md:border-r md:border-b-0 lg:col-span-3">
          <AnimePoster
            src={anime.posterUrl}
            alt={`${anime.title} poster`}
            title={anime.title}
            aspectClass="aspect-[3/4] md:h-full"
            priority
            imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
          <span className="pointer-events-none absolute top-3 left-3 bg-[#06070b]/85 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#ff6b79] uppercase">
            Lead Broadcast
          </span>
        </div>

        <div className="flex flex-col justify-between gap-5 p-6 sm:p-8 md:col-span-8 lg:col-span-9">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-medium text-[var(--accent)]">
                現在放送中 · Current Season
              </span>
              {metaParts.length > 0 ? (
                <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  {metaParts.join(' · ')}
                </span>
              ) : null}
            </div>

            <h3 className="font-display text-2xl font-bold leading-tight tracking-tight text-[var(--text-primary)] transition-colors duration-200 group-hover:text-[var(--accent)] sm:text-3xl lg:text-4xl">
              {anime.title}
            </h3>

            {anime.synopsis ? (
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                {anime.synopsis}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-4">
            <p className="font-mono text-xs text-[var(--text-muted)]">
              {(anime.genres || [])
                .slice(0, 4)
                .map((g) => g.name)
                .join(' / ')}
            </p>
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase transition-colors group-hover:text-[var(--accent)]">
              Inspect Series
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function AnimeShowcaseStage({
  airingList = [],
  popularList = [],
  loading = false,
}) {
  const airingReelRef = useRef(null);
  const [reelEdges, setReelEdges] = useState({ canScrollLeft: false, canScrollRight: true });

  const leadAiring = airingList[0] || null;
  const reelAiring = airingList.slice(1, 9);
  const topPopular = popularList.slice(0, 8);

  const handleReelEdges = useCallback((nextState) => {
    setReelEdges((prev) =>
      prev.canScrollLeft === nextState.canScrollLeft &&
      prev.canScrollRight === nextState.canScrollRight
        ? prev
        : nextState
    );
  }, []);

  const scrollReel = (direction) => {
    airingReelRef.current?.scrollByStep(direction);
  };

  return (
    <div id="anime-stage">
      <CinemaMarqueeStrip />

      {/* LIVE SECTION A: Seasonal Broadcast Reel — Asymmetric Lead + Drag-to-Explore Filmstrip */}
      {!loading && airingList.length > 0 ? (
        <section className="border-b border-[var(--border-hairline)]">
          <Container className="py-12 sm:py-16">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: CINEMA_EASE }}
              className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="space-y-2">
                <p className="font-mono text-xs font-medium tracking-[0.2em] text-[var(--accent)] uppercase">
                  季節の注目作 · Drag to Explore
                </p>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl">
                  Season Broadcast Reel
                </h2>
              </div>

              <div className="flex items-center gap-3">
                {reelAiring.length > 0 ? (
                  <div className="hidden items-center gap-1.5 sm:flex">
                    <button
                      type="button"
                      onClick={() => scrollReel(-1)}
                      disabled={!reelEdges.canScrollLeft}
                      aria-label="Scroll airing reel left"
                      className="inline-flex h-10 w-10 items-center justify-center border border-[var(--border-strong)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollReel(1)}
                      disabled={!reelEdges.canScrollRight}
                      aria-label="Scroll airing reel right"
                      className="inline-flex h-10 w-10 items-center justify-center border border-[var(--border-strong)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}

                <Link
                  to="/anime?status=airing"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] whitespace-nowrap transition-colors"
                >
                  All Airing
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </motion.div>

            <div className="mt-8 space-y-8">
              <AiringSpotlightCard anime={leadAiring} />

              {reelAiring.length > 0 ? (
                <DragCarousel
                  ref={airingReelRef}
                  ariaLabel="Currently airing anime carousel — drag or swipe horizontally"
                  fadeColorClass="from-[var(--bg-canvas)]"
                  onScrollStateChange={handleReelEdges}
                >
                  {reelAiring.map((anime, index) => (
                    <motion.div
                      key={anime.id}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{ duration: 0.5, delay: (index % 4) * 0.055, ease: CINEMA_EASE }}
                      className="w-[66vw] shrink-0 snap-start sm:w-[235px] lg:w-[255px]"
                    >
                      <AnimeCard anime={anime} priority={index < 2} />
                    </motion.div>
                  ))}
                </DragCarousel>
              ) : null}
            </div>
          </Container>
        </section>
      ) : null}

      {/* LIVE SECTION B: Most Popular — Monumental Ranked Editorial Showcase */}
      {!loading && topPopular.length > 0 ? (
        <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/45">
          <Container className="py-12 sm:py-16">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: CINEMA_EASE }}
              className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="space-y-2">
                <p className="font-mono text-xs font-medium tracking-[0.2em] text-[var(--accent)] uppercase">
                  人気作品 · Global Canon
                </p>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl">
                  Most Popular
                </h2>
              </div>

              <Link
                to="/anime?order_by=popularity"
                className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] whitespace-nowrap transition-colors"
              >
                Explore Full Chart
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </motion.div>

            <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:pb-4">
              {topPopular.map((anime, index) => (
                <motion.div
                  key={anime.id}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.52, delay: (index % 4) * 0.055, ease: CINEMA_EASE }}
                  className={index % 2 === 1 ? 'lg:translate-y-4' : ''}
                >
                  <AnimeCard anime={anime} rankIndex={index + 1} />
                </motion.div>
              ))}
            </div>
          </Container>
        </section>
      ) : null}
    </div>
  );
}
