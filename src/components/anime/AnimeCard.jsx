import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Info, Star, X } from 'lucide-react';
import { prefersReducedMotion, supportsFinePointer } from '../../utils/motion.js';
import { AnimePoster } from './AnimePoster.jsx';

export function AnimeCard({ anime, priority = false, rankIndex = null }) {
  const frameRef = useRef(null);
  const spotRef = useRef(null);
  const [touchRevealed, setTouchRevealed] = useState(false);

  const metaParts = [];
  if (anime.type) {
    metaParts.push(anime.type);
  }
  if (anime.episodes) {
    metaParts.push(`${anime.episodes} ep`);
  } else if (anime.year) {
    metaParts.push(String(anime.year));
  }
  if (anime.score !== null && anime.score !== undefined) {
    metaParts.push(anime.score.toFixed(1));
  }

  const genres = (anime.genres || [])
    .slice(0, 3)
    .map((g) => g?.name)
    .filter(Boolean);
  const genreLabel = genres.slice(0, 2).join(' · ');
  const studioName = anime.studios?.[0]?.name || null;
  const synopsisText = typeof anime.synopsis === 'string' ? anime.synopsis.trim() : '';

  const handlePointerMove = useCallback((event) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion() || !supportsFinePointer()) {
      return;
    }
    const el = frameRef.current;
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 7.5;
    const rotateX = (0.5 - py) * 6.5;

    el.style.transform = `perspective(840px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
    if (spotRef.current) {
      spotRef.current.style.background = `radial-gradient(240px circle at ${Math.round(px * 100)}% ${Math.round(py * 100)}%, rgba(255,255,255,0.22), rgba(225,29,46,0.08) 46%, transparent 74%)`;
      spotRef.current.style.opacity = '1';
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (frameRef.current) {
      frameRef.current.style.transform = '';
    }
    if (spotRef.current) {
      spotRef.current.style.opacity = '0';
    }
  }, []);

  const toggleTouchOverlay = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setTouchRevealed((prev) => !prev);
  };

  return (
    <article
      className="group relative flex flex-col"
      onMouseLeave={handlePointerLeave}
    >
      {/* Interactive Poster Stage with Subtle Cursor Depth & Info Reveal */}
      <div
        ref={frameRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[transform,border-color,box-shadow] duration-300 ease-out will-change-transform group-hover:border-[var(--accent)]/80 group-hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)] group-focus-within:border-[var(--accent)]/80"
      >
        <Link
          to={`/anime/${anime.id}`}
          draggable={false}
          className="block focus-visible:outline-none"
        >
          <AnimePoster
            src={anime.posterUrl}
            alt={`${anime.title} poster`}
            title={anime.title}
            priority={priority}
            imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.06] group-focus-within:scale-[1.04]"
          />
        </Link>

        {/* Subtle cursor-responsive studio light highlight (fine pointers only, zero React re-renders) */}
        <div
          ref={spotRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        />

        {/* Top Row: Rank index + Rating & Touch Info Trigger */}
        <div className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex items-start justify-between p-2.5">
          {rankIndex !== null ? (
            <span
              aria-label={`Rank ${rankIndex}`}
              className="bg-[#06070b]/88 px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums backdrop-blur-xs"
            >
              {String(rankIndex).padStart(2, '0')}
            </span>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1.5">
            {anime.score !== null && anime.score !== undefined ? (
              <span className="inline-flex items-center gap-1 bg-[#06070b]/82 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#fbbf24] tabular-nums backdrop-blur-xs">
                <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                {anime.score.toFixed(1)}
              </span>
            ) : null}

            {/* Touch-device info reveal toggle (hidden on hover-capable desktops) */}
            <button
              type="button"
              onClick={toggleTouchOverlay}
              aria-label={touchRevealed ? `Hide ${anime.title} preview` : `Preview ${anime.title} details`}
              aria-expanded={touchRevealed}
              className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center bg-[#06070b]/84 text-white/90 backdrop-blur-xs transition-colors hover:bg-[var(--accent)] hover:text-white active:scale-95 sm:hidden cursor-pointer"
            >
              {touchRevealed ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Info className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Animated Information Reveal Drawer (Hover / Focus-Within / Touch Toggle) */}
        <div
          className={`absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end bg-gradient-to-t from-[#06070b]/98 via-[#06070b]/90 to-transparent px-3.5 pt-14 pb-3.5 text-white transition-[opacity,transform] duration-300 ease-out ${
            touchRevealed
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-3 opacity-0 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100'
          }`}
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-white/80 tabular-nums">
              {anime.type ? <span>{anime.type}</span> : null}
              {anime.episodes ? <span>· {anime.episodes} Episodes</span> : null}
              {studioName ? <span className="truncate">· {studioName}</span> : null}
            </div>

            {synopsisText ? (
              <p className="line-clamp-2 text-[11px] leading-relaxed text-white/86">
                {synopsisText}
              </p>
            ) : genres.length > 0 ? (
              <p className="line-clamp-1 font-mono text-[11px] text-white/80">
                {genres.join(' · ')}
              </p>
            ) : null}

            <Link
              to={`/anime/${anime.id}`}
              draggable={false}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 bg-[var(--accent)] px-3 py-2 text-[11px] font-semibold tracking-wider text-[var(--accent-ink)] uppercase transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>View Details</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Always-accessible Card Metadata Below Poster (Zero-Latency Visibility) */}
      <Link
        to={`/anime/${anime.id}`}
        draggable={false}
        className="mt-3 flex flex-1 flex-col gap-1 focus-visible:outline-none"
      >
        {metaParts.length > 0 ? (
          <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
            {metaParts.join(' · ')}
          </p>
        ) : null}

        <h3 className="font-display text-base font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 transition-colors duration-150 group-hover:text-[var(--accent)]">
          {anime.title}
        </h3>

        {genreLabel ? (
          <p className="text-xs text-[var(--text-secondary)] line-clamp-1">{genreLabel}</p>
        ) : null}
      </Link>
    </article>
  );
}
