import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Radio, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { CINEMA_EASE } from '../../utils/motion.js';
import { Container } from '../ui/index.js';

const PANEL_ACCENTS = [
  {
    index: '01',
    accent: '#e11d2e',
    jpTag: '放送中',
    fallbackTitle: 'Seasonal Action',
    fallbackTagline: 'High-stakes choreography and kinetic animation broadcasting this season.',
    fallbackGenres: ['Action', 'Adventure'],
    fallbackSrc: '/images/editorial/genre-action-fantasy.webp',
    fallbackAlt: 'Original anime action illustration — glowing spirit sword over misty alpine shrine',
  },
  {
    index: '02',
    accent: '#a78bfa',
    jpTag: '新作',
    fallbackTitle: 'Mythic Fantasy',
    fallbackTagline: 'Lantern-lit realms, supernatural folklore, and sweeping seasonal arcs.',
    fallbackGenres: ['Fantasy', 'Supernatural'],
    fallbackSrc: '/images/editorial/hero-astral-shrine.webp',
    fallbackAlt: 'Original anime fantasy illustration — astral lantern shrine beneath starry sky',
  },
  {
    index: '03',
    accent: '#38bdf8',
    jpTag: '話題作',
    fallbackTitle: 'Neon Sci-Fi',
    fallbackTagline: 'Rain-soaked futuristic horizons and bold visual storytelling on air now.',
    fallbackGenres: ['Sci-Fi', 'Mystery'],
    fallbackSrc: '/images/editorial/genre-scifi-mystery.webp',
    fallbackAlt: 'Original anime sci-fi illustration — rain-drenched neon Tokyo alleyway at night',
  },
  {
    index: '04',
    accent: '#fb923c',
    jpTag: '注目',
    fallbackTitle: 'Character Drama',
    fallbackTagline: 'Quiet seasonal craft, emotional depth, and memorable ensemble stories.',
    fallbackGenres: ['Drama', 'Slice of Life'],
    fallbackSrc: '/images/editorial/genre-drama-slice.webp',
    fallbackAlt: 'Original anime drama illustration — sunlit coastal Japanese railway overlooking sea',
  },
  {
    index: '05',
    accent: '#f43f5e',
    jpTag: '推理',
    fallbackTitle: 'Midnight Mystery',
    fallbackTagline: 'Twisting investigations, psychological intrigue, and cliffhanger broadcasts.',
    fallbackGenres: ['Mystery', 'Thriller'],
    fallbackSrc: '/images/editorial/genre-mystery-noir.webp',
    fallbackAlt: 'Original anime mystery illustration — vintage train crossing a lantern-lit stone bridge',
  },
  {
    index: '06',
    accent: '#fbbf24',
    jpTag: '冒険',
    fallbackTitle: 'Grand Adventure',
    fallbackTagline: 'Uncharted horizons and weekly odysseys lighting up the current broadcast slate.',
    fallbackGenres: ['Adventure', 'Fantasy'],
    fallbackSrc: '/images/editorial/genre-adventure-sky.webp',
    fallbackAlt: 'Original anime adventure illustration — brass airship sailing past floating islands',
  },
];

function formatSpineTitle(title) {
  if (!title) {
    return '';
  }
  return title.length > 26 ? `${title.slice(0, 24).trimEnd()}…` : title;
}

function buildUniqueAiringPanels(airingAnime = [], showcaseAnime = []) {
  const seenIds = new Set();
  const seenImages = new Set();
  const uniqueAiring = [];

  const pushUnique = (list, requireAiringStatus = false) => {
    if (!Array.isArray(list)) {
      return;
    }
    for (const item of list) {
      if (!item || !item.posterUrl) {
        continue;
      }
      if (requireAiringStatus) {
        const statusText = String(item.status || '').toLowerCase();
        if (statusText && !statusText.includes('airing') && !statusText.includes('releasing')) {
          continue;
        }
      }
      const idKey = String(item.id ?? item.title ?? '');
      const imgKey = String(item.posterUrl).trim();
      if (!idKey || !imgKey || seenIds.has(idKey) || seenImages.has(imgKey)) {
        continue;
      }
      seenIds.add(idKey);
      seenImages.add(imgKey);
      uniqueAiring.push(item);
      if (uniqueAiring.length >= PANEL_ACCENTS.length) {
        return;
      }
    }
  };

  // Prioritize live currently airing titles first, guaranteeing zero duplicates
  pushUnique(airingAnime, false);

  // If fewer than 6 airing titles arrived, fill remaining slots with unique airing items from showcase pool
  if (uniqueAiring.length < PANEL_ACCENTS.length) {
    pushUnique(showcaseAnime, true);
  }

  return PANEL_ACCENTS.map((slot, idx) => {
    const anime = uniqueAiring[idx] || null;
    if (anime) {
      const genres = (anime.genres || [])
        .map((g) => g?.name)
        .filter(Boolean)
        .slice(0, 3);
      const metaParts = [
        anime.type || 'TV',
        anime.episodes ? `${anime.episodes} Eps` : 'Ongoing',
        anime.studios?.[0]?.name || null,
      ].filter(Boolean);

      return {
        key: `airing-${anime.id}`,
        index: slot.index,
        accent: slot.accent,
        jpTag: slot.jpTag,
        title: anime.title,
        spineTitle: formatSpineTitle(anime.title),
        tagline:
          anime.synopsis ||
          'Currently broadcasting this season — explore episodes, ratings, and community reviews.',
        genres: genres.length > 0 ? genres : slot.fallbackGenres,
        metaLine: metaParts.join(' · '),
        score: typeof anime.score === 'number' ? anime.score : null,
        imageSrc: anime.posterUrl,
        imageAlt: `${anime.title} — currently airing anime poster`,
        to: `/anime/${anime.id}`,
        isLive: true,
      };
    }

    return {
      key: `fallback-${slot.index}`,
      index: slot.index,
      accent: slot.accent,
      jpTag: slot.jpTag,
      title: slot.fallbackTitle,
      spineTitle: slot.fallbackTitle,
      tagline: slot.fallbackTagline,
      genres: slot.fallbackGenres,
      metaLine: 'Current Season',
      score: null,
      imageSrc: slot.fallbackSrc,
      imageAlt: slot.fallbackAlt,
      to: '/anime?status=airing',
      isLive: false,
    };
  });
}

export function GenreCollageSection({
  airingAnime = [],
  showcaseAnime = [],
  loading = false,
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  const panels = useMemo(
    () => buildUniqueAiringPanels(airingAnime, showcaseAnime),
    [airingAnime, showcaseAnime]
  );

  const showSkeleton = loading && airingAnime.length === 0;

  return (
    <section
      aria-label="Currently Airing Interactive Anime Panels"
      className="relative overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] transition-colors duration-200"
    >
      <Container className="py-12 sm:py-16 lg:py-20">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: CINEMA_EASE }}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="min-w-0 space-y-2.5 sm:space-y-3">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-7 shrink-0 bg-[var(--accent)]" aria-hidden="true" />
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.2em] text-[var(--accent)] uppercase sm:text-xs">
                <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                現在放送中 · Currently Airing
              </span>
            </div>
            <h2 className="font-display text-3xl font-extrabold leading-[1.04] tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl">
              Currently Airing
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              Six distinct series broadcasting right now — hover, tap, or focus any panel to
              inspect this season&apos;s live AniList lineup.
            </p>
          </div>

          <Link
            to="/anime?status=airing"
            className="group inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[var(--text-primary)] whitespace-nowrap transition-colors hover:text-[var(--accent)] sm:self-auto"
          >
            All Currently Airing
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </motion.div>

        {showSkeleton ? (
          <>
            {/* Desktop / Tablet Loading Skeleton */}
            <div
              aria-hidden="true"
              className="mt-10 hidden h-[480px] w-full gap-1.5 md:flex lg:mt-12 lg:h-[580px] xl:h-[620px]"
            >
              {PANEL_ACCENTS.map((slot, idx) => (
                <div
                  key={slot.index}
                  style={{ flexGrow: idx === 0 ? 3.5 : 0.88, flexBasis: 0 }}
                  className="animate-pulse border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
                />
              ))}
            </div>
            {/* Mobile Loading Skeleton */}
            <div
              aria-hidden="true"
              className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:hidden"
            >
              {PANEL_ACCENTS.slice(0, 4).map((slot) => (
                <div
                  key={`sk-mob-${slot.index}`}
                  className="h-[360px] animate-pulse border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
                />
              ))}
            </div>
          </>
        ) : (
          <>
            {/* TABLET & DESKTOP (md+): Expanding Horizontal 6-Panel Currently Airing Showcase */}
            <div
              className="mt-10 hidden h-[490px] w-full items-stretch md:flex lg:mt-12 lg:h-[580px] xl:h-[630px]"
              role="list"
              aria-label="Currently airing anime panels"
            >
              {panels.map((panel, idx) => {
                const isExpanded = idx === activeIndex;

                return (
                  <motion.div
                    key={panel.key}
                    role="listitem"
                    animate={{ flexGrow: isExpanded ? 3.5 : 0.88 }}
                    transition={{ duration: 0.58, ease: CINEMA_EASE }}
                    style={{ flexBasis: 0, zIndex: isExpanded ? 20 : 10 + idx }}
                    className={`relative min-w-[56px] overflow-hidden border bg-[var(--bg-subtle)] transition-[border-color,box-shadow] duration-300 lg:min-w-[74px] xl:min-w-[82px] ${
                      idx > 0 ? '-ml-[1px]' : ''
                    } ${
                      isExpanded
                        ? 'border-[var(--accent)] shadow-[0_24px_60px_-14px_rgba(200,25,41,0.34)] dark:shadow-[0_28px_72px_-12px_rgba(225,29,46,0.42)]'
                        : 'border-[var(--border-hairline)] dark:border-white/20'
                    }`}
                  >
                    <Link
                      to={panel.to}
                      title={panel.title}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onFocus={() => setActiveIndex(idx)}
                      onClick={(event) => {
                        const isHoverCapable =
                          typeof window !== 'undefined' &&
                          window.matchMedia('(hover: hover)').matches;
                        if (!isExpanded && !isHoverCapable) {
                          event.preventDefault();
                          setActiveIndex(idx);
                        }
                      }}
                      aria-expanded={isExpanded}
                      className="group relative block h-full w-full overflow-hidden bg-[#080a10] text-white focus-visible:outline-none"
                    >
                      {/* Distinct Currently Airing Anime Artwork */}
                      <motion.img
                        src={panel.imageSrc}
                        alt={panel.imageAlt}
                        loading="lazy"
                        decoding="async"
                        animate={{
                          scale: isExpanded ? 1.05 : 1.01,
                          x: isExpanded ? -6 : 0,
                          filter: isExpanded
                            ? 'brightness(1) saturate(1.06)'
                            : 'brightness(0.76) saturate(1.02)',
                        }}
                        transition={{ duration: 0.62, ease: CINEMA_EASE }}
                        className="h-full w-full object-cover object-top will-change-transform"
                      />

                      {/* Bottom & Top Contrast Scrims (guarantees crisp legibility in both Light & Dark Mode) */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070b]/96 via-[#06070b]/42 to-transparent"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#06070b]/70 to-transparent"
                      />

                      {/* Top Panel-Colored Active Accent Bar */}
                      <motion.span
                        aria-hidden="true"
                        animate={{ scaleX: isExpanded ? 1 : 0 }}
                        transition={{ duration: 0.45, ease: CINEMA_EASE }}
                        style={{ backgroundColor: panel.accent }}
                        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left"
                      />

                      {/* Top Bar: Index + Airing Badge & Score */}
                      <div className="absolute top-4 right-4 left-4 flex items-center justify-between gap-2 lg:top-5 lg:right-5 lg:left-5">
                        <span
                          className={`font-mono text-xs font-bold tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] transition-colors ${
                            isExpanded ? 'text-white' : 'text-white/85'
                          }`}
                        >
                          {panel.index}
                        </span>

                        {isExpanded ? (
                          <div className="flex items-center gap-2">
                            {panel.score !== null ? (
                              <span className="inline-flex items-center gap-1 bg-[#06070b]/78 px-2 py-1 font-mono text-[10px] font-semibold text-[#fbbf24] tabular-nums backdrop-blur-sm">
                                <Star
                                  className="h-3 w-3 fill-current"
                                  aria-hidden="true"
                                />
                                {panel.score.toFixed(1)}
                              </span>
                            ) : null}
                            <span className="bg-[#06070b]/78 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.16em] text-white/95 uppercase backdrop-blur-sm">
                              {panel.isLive ? 'Airing Now' : 'Current Season'}
                            </span>
                          </div>
                        ) : null}
                      </div>

                      {/* Collapsed Spine Vertical Typography */}
                      <motion.div
                        aria-hidden={isExpanded}
                        animate={{
                          opacity: isExpanded ? 0 : 1,
                          y: isExpanded ? -14 : 0,
                        }}
                        transition={{ duration: 0.26, ease: CINEMA_EASE }}
                        className="pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center justify-end gap-2.5 px-1 lg:bottom-7 lg:gap-3"
                      >
                        <span
                          className="h-5 w-[2px] shrink-0 lg:h-6"
                          style={{ backgroundColor: panel.accent }}
                        />
                        <span className="ah-vertical-jp font-mono text-[10px] font-semibold tracking-[0.22em] text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] lg:text-xs">
                          {panel.jpTag}
                        </span>
                        <span className="ah-vertical-jp max-h-[260px] overflow-hidden font-display text-base font-extrabold tracking-[0.04em] text-white uppercase drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] lg:max-h-[330px] lg:text-xl">
                          {panel.spineTitle}
                        </span>
                      </motion.div>

                      {/* Expanded Currently Airing Dossier & CTA */}
                      <motion.div
                        animate={{
                          opacity: isExpanded ? 1 : 0,
                          y: isExpanded ? 0 : 20,
                        }}
                        transition={{
                          duration: 0.38,
                          delay: isExpanded ? 0.1 : 0,
                          ease: CINEMA_EASE,
                        }}
                        className={`absolute inset-x-0 bottom-0 p-5 lg:p-7 xl:p-9 ${
                          isExpanded ? 'pointer-events-auto' : 'pointer-events-none'
                        }`}
                      >
                        <div className="max-w-lg space-y-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className="h-[2px] w-6 shrink-0"
                              style={{ backgroundColor: panel.accent }}
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-white/92">
                              {panel.jpTag}
                            </span>
                            <span className="font-mono text-[11px] text-white/75">
                              {panel.genres.join(' · ')}
                            </span>
                          </div>

                          <h3 className="line-clamp-2 font-display text-2xl font-extrabold leading-[1.06] tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)] lg:text-3xl xl:text-4xl">
                            {panel.title}
                          </h3>

                          <p className="line-clamp-2 text-xs leading-relaxed text-white/88 lg:text-sm">
                            {panel.tagline}
                          </p>

                          <p className="font-mono text-[11px] text-white/72 tabular-nums">
                            {panel.metaLine}
                          </p>

                          <div className="pt-1.5">
                            <span className="inline-flex items-center gap-2 bg-[var(--accent)] px-4 py-2 text-xs font-semibold tracking-wider text-[var(--accent-ink)] uppercase transition-colors group-hover:bg-[var(--accent-hover)] lg:px-5 lg:py-2.5">
                              Inspect Series
                              <ArrowRight
                                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* MOBILE (< md): Responsive Touch-Friendly Cards (Horizontal Snap on Phones, 2-Col Grid on Small Tablets) */}
            <div
              className="ah-no-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 md:hidden"
              role="list"
              aria-label="Currently airing anime"
            >
              {panels.map((panel) => (
                <Link
                  key={`mobile-${panel.key}`}
                  role="listitem"
                  to={panel.to}
                  className="group relative flex h-[410px] w-[82vw] max-w-[320px] shrink-0 snap-start flex-col justify-between overflow-hidden border border-[var(--border-hairline)] bg-[#080a10] p-5 text-white shadow-sm transition-[border-color,transform] duration-200 hover:border-[var(--accent)] sm:h-[400px] sm:w-full sm:max-w-none dark:border-white/15 dark:shadow-none"
                >
                  <img
                    src={panel.imageSrc}
                    alt={panel.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070b]/96 via-[#06070b]/40 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#06070b]/70 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: panel.accent }}
                    className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="bg-[#06070b]/72 px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums backdrop-blur-sm">
                      {panel.index}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {panel.score !== null ? (
                        <span className="inline-flex items-center gap-1 bg-[#06070b]/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#fbbf24] tabular-nums backdrop-blur-sm">
                          <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                          {panel.score.toFixed(1)}
                        </span>
                      ) : null}
                      <span className="bg-[#06070b]/75 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-white/95 uppercase backdrop-blur-sm">
                        Airing
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10 space-y-2">
                    <p className="font-mono text-[10px] tracking-[0.14em] text-white/78 uppercase">
                      {panel.genres.join(' · ')}
                    </p>
                    <h3 className="line-clamp-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-white">
                      {panel.title}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-white/85">
                      {panel.tagline}
                    </p>
                    <p className="font-mono text-[10px] text-white/70 tabular-nums">
                      {panel.metaLine}
                    </p>
                    <span className="inline-flex items-center gap-2 pt-1 font-mono text-xs font-semibold tracking-wider text-white uppercase transition-colors group-hover:text-[#ff6b79]">
                      Inspect Series
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </Container>
    </section>
  );
}
