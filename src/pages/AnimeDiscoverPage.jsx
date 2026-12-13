import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RefreshCw, Search, X } from 'lucide-react';
import { fetchAnimeDiscovery, fetchAnimeGenres } from '../api/anime.js';
import { getUserSafeErrorMessage } from '../api/client.js';
import { AnimeCard } from '../components/anime/AnimeCard.jsx';
import { AnimeGridSkeleton } from '../components/anime/AnimeCardSkeleton.jsx';
import { Button, Container, StatePanel } from '../components/ui/index.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';

const SORT_OPTIONS = [
  { value: 'popularity:asc', label: 'Most Popular', orderBy: 'popularity', sort: 'asc' },
  { value: 'score:desc', label: 'Highest Rated', orderBy: 'score', sort: 'desc' },
  { value: 'start_date:desc', label: 'Newest Releases', orderBy: 'start_date', sort: 'desc' },
  { value: 'favorites:desc', label: 'Most Favorited', orderBy: 'favorites', sort: 'desc' },
  { value: 'title:asc', label: 'Title (A–Z)', orderBy: 'title', sort: 'asc' },
];

const TYPE_OPTIONS = [
  { value: '', label: 'All formats' },
  { value: 'tv', label: 'TV Series' },
  { value: 'movie', label: 'Movie' },
  { value: 'ova', label: 'OVA' },
  { value: 'ona', label: 'ONA' },
  { value: 'special', label: 'Special' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'airing', label: 'Currently Airing' },
  { value: 'complete', label: 'Completed' },
  { value: 'upcoming', label: 'Upcoming' },
];

const DEFAULT_LIMIT = 18;
const COLLAPSED_GENRE_COUNT = 12;

function parseGenresParam(raw) {
  if (!raw) {
    return [];
  }
  return raw
    .split(',')
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, 3);
}

function resolveSortValue(orderBy, sort) {
  const match = SORT_OPTIONS.find(
    (opt) => opt.orderBy === orderBy && (!sort || opt.sort === sort)
  );
  return match ? match.value : 'popularity:asc';
}

export function AnimeDiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get('q') || '';
  const rawGenresParam = searchParams.get('genres') || '';
  const selectedGenres = useMemo(
    () => parseGenresParam(rawGenresParam),
    [rawGenresParam]
  );
  const selectedType = searchParams.get('type') || '';
  const selectedStatus = searchParams.get('status') || '';
  const sortValue = resolveSortValue(
    searchParams.get('order_by') || 'popularity',
    searchParams.get('sort') || ''
  );
  const currentSort =
    SORT_OPTIONS.find((opt) => opt.value === sortValue) || SORT_OPTIONS[0];
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const debouncedSearch = useDebouncedValue(searchInput, 350);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    if (urlQuery !== searchInput.trim()) {
      setSearchInput(urlQuery);
    }
  }

  const [genres, setGenres] = useState([]);
  const [genresError, setGenresError] = useState(false);
  const [showAllGenres, setShowAllGenres] = useState(false);

  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: DEFAULT_LIMIT,
    totalPages: 1,
    hasNextPage: false,
    totalItems: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const requestIdRef = useRef(0);

  // Push debounced search value to URL params cleanly
  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed === urlQuery) {
      return;
    }

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (trimmed) {
          next.set('q', trimmed);
        } else {
          next.delete('q');
        }
        next.delete('page');
        return next;
      },
      { replace: true }
    );
  }, [debouncedSearch, urlQuery, setSearchParams]);

  // Load genre taxonomy once
  useEffect(() => {
    const controller = new AbortController();
    fetchAnimeGenres({ signal: controller.signal })
      .then((list) => {
        setGenres(list);
        setGenresError(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') {
          return;
        }
        setGenresError(true);
      });

    return () => controller.abort();
  }, []);

  const genresKey = selectedGenres.join(',');

  // Fetch discovery results with stale-response prevention
  useEffect(() => {
    const controller = new AbortController();
    const requestId = ++requestIdRef.current;
    let active = true;

    Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      setLoading(true);
      setError(null);

      fetchAnimeDiscovery(
        {
          q: urlQuery,
          genres: selectedGenres,
          type: selectedType,
          status: selectedStatus,
          orderBy: currentSort.orderBy,
          sort: currentSort.sort,
          page,
          limit: DEFAULT_LIMIT,
        },
        { signal: controller.signal }
      )
        .then((data) => {
          if (requestId !== requestIdRef.current || !active) {
            return;
          }
          setResults(data.items || []);
          setPagination(
            data.pagination || {
              page,
              limit: DEFAULT_LIMIT,
              totalPages: 1,
              hasNextPage: false,
              totalItems: null,
            }
          );
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name === 'AbortError' || requestId !== requestIdRef.current || !active) {
            return;
          }
          setError(
            getUserSafeErrorMessage(err, 'Unable to load anime discovery results right now.')
          );
          setLoading(false);
        });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    urlQuery,
    genresKey,
    selectedGenres,
    selectedType,
    selectedStatus,
    currentSort.orderBy,
    currentSort.sort,
    page,
    reloadToken,
  ]);

  const updateFilterParam = useCallback(
    (updater) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        updater(next);
        next.delete('page');
        return next;
      });
    },
    [setSearchParams]
  );

  const handleToggleGenre = (genreId) => {
    updateFilterParam((next) => {
      const current = parseGenresParam(next.get('genres'));
      let updated;
      if (current.includes(genreId)) {
        updated = current.filter((id) => id !== genreId);
      } else if (current.length >= 3) {
        updated = [...current.slice(1), genreId];
      } else {
        updated = [...current, genreId];
      }

      if (updated.length > 0) {
        next.set('genres', updated.join(','));
      } else {
        next.delete('genres');
      }
    });
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages || nextPage === page) {
      return;
    }
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage === 1) {
        next.delete('page');
      } else {
        next.set('page', String(nextPage));
      }
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = Boolean(
    urlQuery ||
      selectedGenres.length > 0 ||
      selectedType ||
      selectedStatus ||
      sortValue !== 'popularity:asc'
  );

  const visibleGenres = useMemo(() => {
    if (showAllGenres || genres.length <= COLLAPSED_GENRE_COUNT) {
      return genres;
    }
    const base = genres.slice(0, COLLAPSED_GENRE_COUNT);
    const baseIds = new Set(base.map((g) => g.id));
    const extraSelected = genres.filter(
      (g) => selectedGenres.includes(g.id) && !baseIds.has(g.id)
    );
    return [...base, ...extraSelected];
  }, [genres, showAllGenres, selectedGenres]);

  return (
    <Container className="py-10 sm:py-14">
      <div className="space-y-8">
        <header className="space-y-2 border-b border-[var(--border-hairline)] pb-6">
          <p className="font-mono text-xs text-[var(--text-muted)]">
            Anime Directory · AniList GraphQL API
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Discover Anime
            </h1>
            {!loading && !error && pagination.totalItems !== null ? (
              <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                {pagination.totalItems.toLocaleString('en-IN')} titles indexed · Page{' '}
                {pagination.page} of {pagination.totalPages}
              </p>
            ) : null}
          </div>
        </header>

        <section aria-label="Search and filter controls" className="space-y-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <label htmlFor="anime-search" className="sr-only">
                Search anime by title
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                id="anime-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search titles (e.g. Frieren, Cowboy Bebop, Monster)"
                className="min-h-11 w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--text-primary)] transition-colors"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search query"
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="md:col-span-3">
              <label htmlFor="anime-sort" className="sr-only">
                Sort order
              </label>
              <select
                id="anime-sort"
                value={sortValue}
                onChange={(e) => {
                  const chosen = SORT_OPTIONS.find((opt) => opt.value === e.target.value);
                  if (!chosen) return;
                  updateFilterParam((next) => {
                    next.set('order_by', chosen.orderBy);
                    next.set('sort', chosen.sort);
                  });
                }}
                className="min-h-11 w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="anime-type" className="sr-only">
                Filter by format
              </label>
              <select
                id="anime-type"
                value={selectedType}
                onChange={(e) =>
                  updateFilterParam((next) => {
                    if (e.target.value) {
                      next.set('type', e.target.value);
                    } else {
                      next.delete('type');
                    }
                  })
                }
                className="min-h-11 w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="anime-status" className="sr-only">
                Filter by airing status
              </label>
              <select
                id="anime-status"
                value={selectedStatus}
                onChange={(e) =>
                  updateFilterParam((next) => {
                    if (e.target.value) {
                      next.set('status', e.target.value);
                    } else {
                      next.delete('status');
                    }
                  })
                }
                className="min-h-11 w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {genres.length > 0 ? (
            <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Genres {selectedGenres.length > 0 ? `(${selectedGenres.length}/3 selected)` : '(select up to 3)'}
                </p>
                <div className="flex items-center gap-4">
                  {genres.length > COLLAPSED_GENRE_COUNT ? (
                    <button
                      type="button"
                      onClick={() => setShowAllGenres((prev) => !prev)}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showAllGenres ? 'Show fewer genres' : `Show all ${genres.length} genres`}
                    </button>
                  ) : null}
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Reset all filters
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Genre filters">
                {visibleGenres.map((genre) => {
                  const isActive = selectedGenres.includes(genre.id);
                  return (
                    <button
                      key={genre.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleToggleGenre(genre.id)}
                      className={`min-h-10 border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {genre.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : genresError ? (
            <p className="text-xs text-[var(--text-muted)]">
              Genre filters are temporarily unavailable; title search and sorting remain active.
            </p>
          ) : null}
        </section>

        <section aria-label="Anime discovery results" className="pt-2">
          {loading ? (
            <AnimeGridSkeleton count={12} />
          ) : error ? (
            <StatePanel
              variant="error"
              title="Unable to load discovery results"
              description={error}
              action={
                <Button variant="secondary" onClick={() => setReloadToken((n) => n + 1)}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry search
                </Button>
              }
            />
          ) : results.length === 0 ? (
            <StatePanel
              variant="empty"
              title="No matching anime found"
              description="No titles matched your current search and filter criteria. Try broadening your query or clearing active genre filters."
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" onClick={handleResetFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-3.5 gap-y-7 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4 xl:grid-cols-6 lg:gap-x-6">
                {results.map((anime, index) => (
                  <AnimeCard key={anime.id} anime={anime} priority={index < 6} />
                ))}
              </div>

              {pagination.totalPages > 1 ? (
                <nav
                  aria-label="Pagination"
                  className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-6"
                >
                  <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    Page {pagination.page} of {pagination.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => handlePageChange(page - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!pagination.hasNextPage && page >= pagination.totalPages}
                      onClick={() => handlePageChange(page + 1)}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </nav>
              ) : null}
            </>
          )}
        </section>
      </div>
    </Container>
  );
}
