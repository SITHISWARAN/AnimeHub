import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, RefreshCw } from 'lucide-react';
import { fetchAnimeDetail } from '../api/anime.js';
import { getUserSafeErrorMessage } from '../api/client.js';
import { AnimeCard } from '../components/anime/AnimeCard.jsx';
import { AnimePoster } from '../components/anime/AnimePoster.jsx';
import { AnimeReviewsSection } from '../components/anime/AnimeReviewsSection.jsx';
import { Button, Container, SectionHeader, StatePanel } from '../components/ui/index.js';

function DetailSkeleton() {
  return (
    <Container className="py-10 sm:py-14">
      <div className="space-y-8 animate-pulse" aria-label="Loading anime details">
        <div className="h-4 w-36 bg-[var(--bg-subtle)]" />
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="aspect-[2/3] w-full max-w-[340px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]" />
          </div>
          <div className="space-y-6 lg:col-span-8">
            <div className="h-3.5 w-44 bg-[var(--bg-subtle)]" />
            <div className="h-11 w-3/4 bg-[var(--bg-subtle)]" />
            <div className="h-20 w-full bg-[var(--bg-subtle)]" />
            <div className="space-y-2.5">
              <div className="h-4 w-full bg-[var(--bg-subtle)]" />
              <div className="h-4 w-11/12 bg-[var(--bg-subtle)]" />
              <div className="h-4 w-4/5 bg-[var(--bg-subtle)]" />
            </div>
          </div>
        </div>
      </div>
    </Container>
  );
}

function formatSeason(season, year) {
  if (season && year) {
    return `${season.charAt(0).toUpperCase()}${season.slice(1)} ${year}`;
  }
  if (year) {
    return String(year);
  }
  return 'Not listed';
}

export function AnimeDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });

    let active = true;

    if (!id || !/^\d+$/.test(id)) {
      Promise.resolve().then(() => {
        if (!active) {
          return;
        }
        setDetail(null);
        setError({
          status: 400,
          message: 'The anime identifier in this URL is invalid.',
        });
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    const controller = new AbortController();
    const requestId = ++requestIdRef.current;

    Promise.resolve().then(() => {
      if (!active || requestId !== requestIdRef.current) {
        return;
      }
      setLoading(true);
      setError(null);

      fetchAnimeDetail(id, { signal: controller.signal })
        .then((data) => {
          if (!active || requestId !== requestIdRef.current) {
            return;
          }
          setDetail(data);
          setLoading(false);
        })
        .catch((err) => {
          if (!active || err?.name === 'AbortError' || requestId !== requestIdRef.current) {
            return;
          }
          setDetail(null);
          setError({
            status: err?.status || 500,
            message: getUserSafeErrorMessage(err, 'Unable to load anime details right now.'),
          });
          setLoading(false);
        });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, reloadToken]);

  if (loading) {
    return <DetailSkeleton />;
  }

  if (error || !detail?.anime) {
    const isNotFound = error?.status === 404 || error?.status === 400;
    return (
      <Container className="py-14 sm:py-20">
        <div className="max-w-2xl space-y-6">
          <Link
            to="/anime"
            className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to anime directory
          </Link>

          <StatePanel
            variant={isNotFound ? 'empty' : 'error'}
            title={isNotFound ? 'Anime record not found' : 'Unable to load anime details'}
            description={error?.message || 'The requested anime record could not be loaded.'}
            action={
              isNotFound ? (
                <Link
                  to="/anime"
                  className="inline-flex min-h-10 items-center bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  Browse anime directory
                </Link>
              ) : (
                <Button variant="secondary" onClick={() => setReloadToken((n) => n + 1)}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Try again
                </Button>
              )
            }
          />
        </div>
      </Container>
    );
  }

  const { anime, recommendations = [], recommendationContext } = detail;

  const metrics = [
    {
      label: 'Score',
      value: anime.score !== null ? anime.score.toFixed(2) : 'Unrated',
      sub: anime.scoredBy ? `${anime.scoredBy.toLocaleString('en-IN')} votes` : null,
    },
    {
      label: 'Ranked',
      value: anime.rank ? `#${anime.rank}` : '—',
      sub: null,
    },
    {
      label: 'Popularity',
      value: anime.popularity ? `#${anime.popularity}` : '—',
      sub: null,
    },
    {
      label: 'Episodes',
      value: anime.episodes !== null ? String(anime.episodes) : 'TBA',
      sub: anime.type || null,
    },
  ];

  const specifications = [
    {
      label: 'Studios',
      value:
        anime.studios?.length > 0
          ? anime.studios.map((s) => s.name).join(', ')
          : 'Not listed',
    },
    {
      label: 'Airing Status',
      value: anime.status || 'Unknown',
    },
    {
      label: 'Release Period',
      value: anime.airedString || formatSeason(anime.season, anime.year),
    },
    {
      label: 'Season',
      value: formatSeason(anime.season, anime.year),
    },
    {
      label: 'Episode Duration',
      value: anime.duration || 'Not listed',
    },
    {
      label: 'Source Material',
      value: anime.source || 'Not listed',
    },
  ];

  const matchedGenreNames = (recommendationContext?.genres || [])
    .map((g) => g.name)
    .join(' & ');

  return (
    <div>
      {anime.bannerUrl ? (
        <div
          aria-hidden="true"
          className="relative h-44 w-full overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] sm:h-56 lg:h-64"
        >
          <img
            src={anime.bannerUrl}
            alt=""
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--bg-canvas)] via-[var(--bg-canvas)]/20 to-black/30" />
        </div>
      ) : null}

      <section className="border-b border-[var(--border-hairline)]">
        <Container className="py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Link
              to="/anime"
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Discover Anime
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-[var(--text-muted)]">{anime.title}</span>
          </nav>

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <div className="mx-auto max-w-[340px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:mx-0">
                <AnimePoster
                  src={anime.posterUrl}
                  alt={`${anime.title} poster`}
                  title={anime.title}
                  aspectClass="aspect-[2/3]"
                  priority
                />
              </div>
            </div>

            <div className="space-y-8 lg:col-span-8">
              <div className="space-y-3">
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  {[anime.type, anime.status, anime.year].filter(Boolean).join(' · ') || 'Anime Entry'}
                </p>

                <h1
                  className="font-display font-semibold tracking-tight text-[var(--text-primary)]"
                  style={{ fontSize: 'clamp(1.9rem, 3.4vw, 3rem)', lineHeight: 1.1 }}
                >
                  {anime.title}
                </h1>

                {anime.japaneseTitle || (anime.canonicalTitle && anime.canonicalTitle !== anime.title) ? (
                  <p className="text-sm text-[var(--text-muted)]">
                    {[
                      anime.canonicalTitle !== anime.title ? anime.canonicalTitle : null,
                      anime.japaneseTitle,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                ) : null}
              </div>

              <dl className="grid grid-cols-2 gap-px border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-4">
                {metrics.map((metric) => (
                  <div key={metric.label} className="bg-[var(--bg-surface)] px-4 py-3.5">
                    <dt className="font-mono text-[11px] text-[var(--text-muted)]">
                      {metric.label}
                    </dt>
                    <dd className="mt-1 font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums">
                      {metric.value}
                    </dd>
                    {metric.sub ? (
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                        {metric.sub}
                      </p>
                    ) : null}
                  </div>
                ))}
              </dl>

              <div className="space-y-3">
                <h2 className="font-sans text-xs font-semibold tracking-wide text-[var(--text-muted)]">
                  Synopsis
                </h2>
                <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px] whitespace-pre-line">
                  {anime.synopsis || 'No synopsis is available from AniList for this title yet.'}
                </p>
              </div>

              {anime.genres?.length > 0 ? (
                <div className="space-y-2.5">
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-[var(--text-muted)]">
                    Genres
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {anime.genres.map((genre) => (
                      <Link
                        key={genre.id}
                        to={`/anime?genres=${genre.id}`}
                        className="inline-flex min-h-9 items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors duration-150"
                      >
                        {genre.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              <dl className="grid gap-x-8 gap-y-4 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2">
                {specifications.map((spec) => (
                  <div key={spec.label} className="space-y-1">
                    <dt className="font-mono text-xs text-[var(--text-muted)]">{spec.label}</dt>
                    <dd className="text-sm text-[var(--text-primary)]">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Container>
      </section>

      {anime.relations?.length > 0 ? (
        <section className="border-b border-[var(--border-hairline)]">
          <Container className="py-12 sm:py-14">
            <SectionHeader
              eyebrow="Franchise & Continuity"
              title="Related Anime"
              description="Direct anime entries linked to this title in the AniList catalog."
            />

            <div className="mt-8 grid gap-px border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-2 lg:grid-cols-3">
              {anime.relations.map((rel) => (
                <Link
                  key={`${rel.relation}-${rel.id}`}
                  to={`/anime/${rel.id}`}
                  className="group flex items-start justify-between gap-4 bg-[var(--bg-surface)] p-5 hover:bg-[var(--bg-subtle)] transition-colors duration-150"
                >
                  <div className="space-y-1">
                    <p className="font-mono text-xs text-[var(--text-muted)]">{rel.relation}</p>
                    <p className="font-display text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                      {rel.name}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)]"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      <section className="border-b border-[var(--border-hairline)]">
        <Container className="py-12 sm:py-14">
          <SectionHeader
            eyebrow="Community Recommendations"
            title="Recommended Similar Titles"
            description={
              matchedGenreNames
                ? `AniList recommendations related to ${matchedGenreNames} fans.`
                : 'Recommended anime sourced from AniList.'
            }
          />

          <div className="mt-8">
            {recommendations.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-3.5 gap-y-7 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4 lg:gap-x-6">
                {recommendations.map((rec) => (
                  <AnimeCard key={rec.id} anime={rec} />
                ))}
              </div>
            ) : (
              <StatePanel
                variant="empty"
                title="No genre recommendations available"
                description={
                  recommendationContext?.unavailable
                    ? 'Secondary recommendations could not be fetched from the upstream catalog right now.'
                    : 'This title does not list enough genre metadata to match similar series.'
                }
              />
            )}
          </div>
        </Container>
      </section>

      <section>
        <Container className="py-12 sm:py-16">
          <AnimeReviewsSection malId={anime.id} animeTitle={anime.title} />
        </Container>
      </section>
    </div>
  );
}
