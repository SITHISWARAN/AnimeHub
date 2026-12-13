import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { CINEMA_EASE } from '../../utils/motion.js';
import { Container } from '../ui/index.js';

/**
 * Eight supported SFW AniList genres mapped to AnimeHub's MyAnimeList-compatible
 * genre IDs so selecting any tile opens `/anime?genres=<id>` directly.
 */
const VISUAL_GENRES = [
  {
    id: 1,
    name: 'Action',
    jp: 'アクション',
    accent: '#e11d2e',
    fallbackSrc: '/images/editorial/genre-action-fantasy.webp',
  },
  {
    id: 10,
    name: 'Fantasy',
    jp: 'ファンタジー',
    accent: '#a78bfa',
    fallbackSrc: '/images/editorial/hero-astral-shrine.webp',
  },
  {
    id: 24,
    name: 'Sci-Fi',
    jp: 'サイエンス',
    accent: '#38bdf8',
    fallbackSrc: '/images/editorial/genre-scifi-mystery.webp',
  },
  {
    id: 8,
    name: 'Drama',
    jp: 'ドラマ',
    accent: '#fb923c',
    fallbackSrc: '/images/editorial/genre-drama-slice.webp',
  },
  {
    id: 7,
    name: 'Mystery',
    jp: 'ミステリー',
    accent: '#f43f5e',
    fallbackSrc: '/images/editorial/genre-mystery-noir.webp',
  },
  {
    id: 2,
    name: 'Adventure',
    jp: '冒険',
    accent: '#fbbf24',
    fallbackSrc: '/images/editorial/genre-adventure-sky.webp',
  },
  {
    id: 22,
    name: 'Romance',
    jp: 'ロマンス',
    accent: '#f472b6',
    fallbackSrc: '/images/editorial/genre-drama-slice.webp',
  },
  {
    id: 37,
    name: 'Supernatural',
    jp: '超自然',
    accent: '#818cf8',
    fallbackSrc: '/images/editorial/hero-astral-shrine.webp',
  },
];

export function GenreExplorerStrip({ showcaseAnime = [] }) {
  const genres = useMemo(() => {
    const validPool = Array.isArray(showcaseAnime)
      ? showcaseAnime.filter((item) => item && item.posterUrl)
      : [];
    const usedIds = new Set();
    const usedPosters = new Set();

    return VISUAL_GENRES.map((genre) => {
      const matched = validPool.find((anime) => {
        const idKey = String(anime.id);
        const imgKey = String(anime.posterUrl).trim();
        if (usedIds.has(idKey) || usedPosters.has(imgKey)) {
          return false;
        }
        return (anime.genres || []).some((g) => Number(g?.id ?? g?.mal_id) === genre.id);
      });

      if (matched) {
        usedIds.add(String(matched.id));
        usedPosters.add(String(matched.posterUrl).trim());
        return {
          ...genre,
          imageSrc: matched.posterUrl,
          imageAlt: `${matched.title} — ${genre.name} anime artwork`,
          sampleTitle: matched.title,
        };
      }

      return {
        ...genre,
        imageSrc: genre.fallbackSrc,
        imageAlt: `${genre.name} editorial anime illustration`,
        sampleTitle: null,
      };
    });
  }, [showcaseAnime]);

  return (
    <section
      aria-label="Browse Anime by Genre"
      className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
    >
      <Container className="py-12 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: CINEMA_EASE }}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-7 shrink-0 bg-[var(--accent)]" aria-hidden="true" />
              <span className="font-mono text-xs font-medium tracking-[0.2em] text-[var(--accent)] uppercase">
                ジャンル図鑑 · Visual Genre Explorer
              </span>
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-4xl">
              Explore by Genre
            </h2>
          </div>

          <Link
            to="/anime"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] whitespace-nowrap transition-colors"
          >
            All 17 Genres
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </motion.div>

        <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:gap-4">
          {genres.map((genre, index) => (
            <motion.div
              key={genre.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: (index % 4) * 0.045, ease: CINEMA_EASE }}
            >
              <Link
                to={`/anime?genres=${genre.id}`}
                className="group relative flex h-32 flex-col justify-between overflow-hidden border border-[var(--border-hairline)] bg-[#080a10] p-4 text-white transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] sm:h-36 dark:border-white/15"
              >
                <img
                  src={genre.imageSrc}
                  alt={genre.imageAlt}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-75 transition-transform duration-500 ease-out group-hover:scale-[1.08] group-hover:opacity-90"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070b]/92 via-[#06070b]/45 to-[#06070b]/30"
                />
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: genre.accent }}
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left scale-x-40 transition-transform duration-300 group-hover:scale-x-100"
                />

                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-medium tracking-[0.18em] text-white/80">
                    {genre.jp}
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-white/65 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                    aria-hidden="true"
                  />
                </div>

                <div className="relative z-10 space-y-0.5">
                  <h3 className="font-display text-lg font-extrabold tracking-tight text-white sm:text-xl">
                    {genre.name}
                  </h3>
                  {genre.sampleTitle ? (
                    <p className="truncate font-mono text-[10px] text-white/70">
                      {genre.sampleTitle}
                    </p>
                  ) : null}
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}
