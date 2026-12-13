import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Film,
  Search,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { fetchAnimeDiscovery } from '../../api/anime.js';
import { getUserSafeErrorMessage } from '../../api/client.js';
import { fetchProducts } from '../../api/store.js';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { formatInrFromPaise } from '../../utils/currency.js';
import { CINEMA_EASE } from '../../utils/motion.js';
import { useSmoothScroll } from '../motion/SmoothScrollProvider.jsx';
import { ProductImage } from '../store/ProductImage.jsx';

const SEARCH_CACHE_TTL_MS = 3 * 60 * 1000;
const MAX_CACHE_ENTRIES = 24;
const searchCache = new Map();

function getCachedSearch(key) {
  const entry = searchCache.get(key);
  if (!entry) {
    return null;
  }
  if (Date.now() - entry.timestamp > SEARCH_CACHE_TTL_MS) {
    searchCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedSearch(key, data) {
  if (searchCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey) {
      searchCache.delete(oldestKey);
    }
  }
  searchCache.set(key, { timestamp: Date.now(), data });
}

const QUICK_JUMPS = [
  { label: 'Currently Airing', meta: 'Seasonal Slate', to: '/anime?status=airing', kind: 'anime' },
  { label: 'Most Popular Anime', meta: 'Global Chart', to: '/anime?order_by=popularity', kind: 'anime' },
  { label: 'Action & Shonen', meta: 'Genre Filter', to: '/anime?genres=1', kind: 'anime' },
  { label: 'Collector Figures', meta: 'INR Storefront', to: '/store?category=Figures', kind: 'store' },
  { label: 'Hardcover Artbooks', meta: 'INR Storefront', to: '/store?category=Artbooks', kind: 'store' },
];

export function GlobalSearchOverlay({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { stopScroll, startScroll } = useSmoothScroll();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 420);

  const [results, setResults] = useState({ anime: [], products: [] });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ anime: null, products: null });
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef(null);
  const listRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    previousFocusRef.current = document.activeElement;
    stopScroll();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      startScroll();
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, stopScroll, startScroll]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const normalized = debouncedQuery.toLowerCase();
    let active = true;

    if (normalized.length < 2) {
      Promise.resolve().then(() => {
        if (!active) {
          return;
        }
        setLoading(false);
        setResults({ anime: [], products: [] });
        setErrors({ anime: null, products: null });
        setActiveIndex(0);
      });
      return () => {
        active = false;
      };
    }

    const cached = getCachedSearch(normalized);
    if (cached) {
      Promise.resolve().then(() => {
        if (!active) {
          return;
        }
        setResults(cached);
        setErrors({ anime: null, products: null });
        setLoading(false);
        setActiveIndex(0);
      });
      return () => {
        active = false;
      };
    }

    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      setLoading(true);
      setErrors({ anime: null, products: null });

      Promise.allSettled([
        fetchAnimeDiscovery({ q: debouncedQuery, limit: 5 }, { signal: controller.signal }),
        fetchProducts({ q: debouncedQuery, limit: 4 }, { signal: controller.signal }),
      ]).then(([animeOutcome, productOutcome]) => {
        if (controller.signal.aborted || !active) {
          return;
        }

        const nextAnime =
          animeOutcome.status === 'fulfilled' && Array.isArray(animeOutcome.value?.items)
            ? animeOutcome.value.items
            : [];
        const nextProducts =
          productOutcome.status === 'fulfilled' && Array.isArray(productOutcome.value?.items)
            ? productOutcome.value.items
            : [];

        const nextAnimeErr =
          animeOutcome.status === 'rejected' && animeOutcome.reason?.name !== 'AbortError'
            ? getUserSafeErrorMessage(
                animeOutcome.reason,
                'Anime search is temporarily rate-limited or unavailable.'
              )
            : null;
        const nextProductErr =
          productOutcome.status === 'rejected' && productOutcome.reason?.name !== 'AbortError'
            ? getUserSafeErrorMessage(
                productOutcome.reason,
                'Merchandise search is temporarily unavailable.'
              )
            : null;

        const payload = { anime: nextAnime, products: nextProducts };
        if (!nextAnimeErr && !nextProductErr) {
          setCachedSearch(normalized, payload);
        }

        setResults(payload);
        setErrors({ anime: nextAnimeErr, products: nextProductErr });
        setLoading(false);
        setActiveIndex(0);
      });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedQuery, isOpen]);

  const flatItems = useMemo(() => {
    if (debouncedQuery.length < 2) {
      return QUICK_JUMPS.map((jump) => ({
        key: `jump-${jump.to}`,
        to: jump.to,
        type: 'jump',
        data: jump,
      }));
    }

    const list = [];
    for (const anime of results.anime) {
      list.push({
        key: `anime-${anime.id}`,
        to: `/anime/${anime.id}`,
        type: 'anime',
        data: anime,
      });
    }
    for (const product of results.products) {
      list.push({
        key: `product-${product.id}`,
        to: `/store/${product.slug}`,
        type: 'product',
        data: product,
      });
    }
    if (debouncedQuery.length >= 2) {
      list.push({
        key: 'all-anime',
        to: `/anime?q=${encodeURIComponent(debouncedQuery)}`,
        type: 'action',
        label: `Search all anime for “${debouncedQuery}”`,
      });
      list.push({
        key: 'all-store',
        to: `/store?q=${encodeURIComponent(debouncedQuery)}`,
        type: 'action',
        label: `Search all merchandise for “${debouncedQuery}”`,
      });
    }
    return list;
  }, [debouncedQuery, results]);

  const safeActiveIndex = flatItems.length > 0 ? Math.min(activeIndex, flatItems.length - 1) : -1;

  const handleSelectItem = (to) => {
    onClose?.();
    navigate(to);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose?.();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (safeActiveIndex >= 0 && flatItems[safeActiveIndex]) {
        handleSelectItem(flatItems[safeActiveIndex].to);
      } else if (query.trim().length > 0) {
        handleSelectItem(`/anime?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  useEffect(() => {
    if (!isOpen || safeActiveIndex < 0) {
      return;
    }
    const activeEl = listRef.current?.querySelector(`[data-search-index="${safeActiveIndex}"]`);
    activeEl?.scrollIntoView?.({ block: 'nearest' });
  }, [safeActiveIndex, isOpen]);

  if (typeof document === 'undefined') {
    return null;
  }

  const hasQuery = debouncedQuery.length >= 2;
  const hasAnyResults = results.anime.length > 0 || results.products.length > 0;
  const animeOffset = 0;
  const productOffset = results.anime.length;
  const actionsOffset = results.anime.length + results.products.length;

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-0 sm:px-4 sm:pt-20 sm:pb-8"
          role="dialog"
          aria-modal="true"
          aria-label="Global AnimeHub search"
          onKeyDown={handleKeyDown}
          data-lenis-prevent
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#06070b]/76 backdrop-blur-sm"
          />

          {/* Command Search Surface */}
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: CINEMA_EASE }}
            className="relative z-10 flex h-[100svh] w-full max-w-2xl flex-col overflow-hidden bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] text-[var(--text-primary)] shadow-2xl sm:h-auto sm:max-h-[78vh] sm:border sm:border-[var(--border-strong)] sm:pb-0"
          >
            {/* Input Row */}
            <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5 sm:px-5">
              <Search
                className="h-5 w-5 shrink-0 text-[var(--accent)]"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls="global-search-results"
                aria-activedescendant={
                  safeActiveIndex >= 0 ? `search-option-${safeActiveIndex}` : undefined
                }
                aria-label="Search anime titles and merchandise"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Search anime titles or collector merchandise…"
                className="min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none sm:text-base"
              />

              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="inline-flex h-8 w-8 items-center justify-center text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close search overlay"
                className="inline-flex h-8 items-center border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 font-mono text-[11px] text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Results / Quick Jumps Body */}
            <div
              ref={listRef}
              id="global-search-results"
              role="listbox"
              className="flex-1 overflow-y-auto px-3 py-3 sm:px-4"
            >
              {!hasQuery ? (
                <div className="space-y-2">
                  <p className="px-2 pt-1 font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--text-muted)] uppercase">
                    {query.trim().length === 1
                      ? 'Keep typing (min 2 characters)…'
                      : 'Quick Navigation'}
                  </p>

                  {QUICK_JUMPS.map((jump, idx) => {
                    const isActive = safeActiveIndex === idx;
                    return (
                      <button
                        key={jump.to}
                        id={`search-option-${idx}`}
                        data-search-index={idx}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectItem(jump.to)}
                        className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[var(--bg-subtle)] text-[var(--accent)]'
                            : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/70'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          {jump.kind === 'store' ? (
                            <ShoppingBag
                              className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Compass
                              className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate text-sm font-semibold">{jump.label}</span>
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                          {jump.meta}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : loading ? (
                <div className="space-y-2.5 p-2" aria-live="polite">
                  <p className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                    Searching AniList &amp; Boutique…
                  </p>
                  {[0, 1, 2, 3].map((row) => (
                    <div
                      key={row}
                      className="flex items-center gap-3 border border-[var(--border-hairline)] p-2"
                    >
                      <div className="h-12 w-10 shrink-0 animate-pulse bg-[var(--bg-subtle)]" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-2/3 animate-pulse bg-[var(--bg-subtle)]" />
                        <div className="h-3 w-1/3 animate-pulse bg-[var(--bg-subtle)]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Inline partial errors */}
                  {errors.anime ? (
                    <p className="border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
                      {errors.anime}
                    </p>
                  ) : null}
                  {errors.products ? (
                    <p className="border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
                      {errors.products}
                    </p>
                  ) : null}

                  {/* Anime Results */}
                  {results.anime.length > 0 ? (
                    <div className="space-y-1">
                      <p className="flex items-center gap-2 px-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--text-muted)] uppercase">
                        <Film className="h-3.5 w-3.5" aria-hidden="true" />
                        Anime Titles
                      </p>

                      {results.anime.map((anime, idx) => {
                        const globalIdx = animeOffset + idx;
                        const isActive = safeActiveIndex === globalIdx;
                        return (
                          <button
                            key={anime.id}
                            id={`search-option-${globalIdx}`}
                            data-search-index={globalIdx}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            onClick={() => handleSelectItem(`/anime/${anime.id}`)}
                            className={`flex w-full items-center gap-3.5 px-2.5 py-2 text-left transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[var(--bg-subtle)]'
                                : 'hover:bg-[var(--bg-subtle)]/65'
                            }`}
                          >
                            <div className="h-14 w-10 shrink-0 overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                              {anime.posterUrl ? (
                                <img
                                  src={anime.posterUrl}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              ) : null}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p
                                className={`truncate font-display text-sm font-semibold ${
                                  isActive
                                    ? 'text-[var(--accent)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {anime.title}
                              </p>
                              <p className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                <span>
                                  {[
                                    anime.type,
                                    anime.episodes ? `${anime.episodes} ep` : null,
                                    anime.year,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ') || 'Anime'}
                                </span>
                                {typeof anime.score === 'number' ? (
                                  <span className="inline-flex items-center gap-0.5 text-[var(--text-secondary)]">
                                    <Star
                                      className="h-3 w-3 fill-[#fbbf24] text-[#fbbf24]"
                                      aria-hidden="true"
                                    />
                                    {anime.score.toFixed(1)}
                                  </span>
                                ) : null}
                              </p>
                            </div>

                            <ArrowRight
                              className={`h-4 w-4 shrink-0 transition-transform ${
                                isActive
                                  ? 'translate-x-0.5 text-[var(--accent)]'
                                  : 'text-[var(--text-muted)] opacity-50'
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* Merchandise Results */}
                  {results.products.length > 0 ? (
                    <div className="space-y-1">
                      <p className="flex items-center gap-2 px-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--text-muted)] uppercase">
                        <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                        Collector Merchandise
                      </p>

                      {results.products.map((product, idx) => {
                        const globalIdx = productOffset + idx;
                        const isActive = safeActiveIndex === globalIdx;
                        return (
                          <button
                            key={product.id}
                            id={`search-option-${globalIdx}`}
                            data-search-index={globalIdx}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            onClick={() => handleSelectItem(`/store/${product.slug}`)}
                            className={`flex w-full items-center gap-3.5 px-2.5 py-2 text-left transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[var(--bg-subtle)]'
                                : 'hover:bg-[var(--bg-subtle)]/65'
                            }`}
                          >
                            <div className="h-12 w-12 shrink-0 overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                              <ProductImage
                                src={product.imageUrl}
                                slug={product.slug}
                                alt=""
                                title={product.title}
                                aspectClass="h-full w-full"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p
                                className={`truncate font-display text-sm font-semibold ${
                                  isActive
                                    ? 'text-[var(--accent)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {product.title}
                              </p>
                              <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-muted)]">
                                {product.category} · {product.animeSeries}
                              </p>
                            </div>

                            <span className="shrink-0 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                              {formatInrFromPaise(product.pricePaise)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* Empty State */}
                  {!hasAnyResults && !errors.anime && !errors.products ? (
                    <div className="py-10 text-center">
                      <p className="font-display text-base font-semibold text-[var(--text-primary)]">
                        No matches for “{debouncedQuery}”
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Try another anime title, series name, or product category like Figures or
                        Artbooks.
                      </p>
                    </div>
                  ) : null}

                  {/* Full Directory Action Links */}
                  <div className="space-y-1 border-t border-[var(--border-hairline)] pt-2">
                    {[
                      {
                        idx: actionsOffset,
                        to: `/anime?q=${encodeURIComponent(debouncedQuery)}`,
                        label: `View all anime results for “${debouncedQuery}”`,
                      },
                      {
                        idx: actionsOffset + 1,
                        to: `/store?q=${encodeURIComponent(debouncedQuery)}`,
                        label: `View all merchandise for “${debouncedQuery}”`,
                      },
                    ].map((action) => {
                      const isActive = safeActiveIndex === action.idx;
                      return (
                        <button
                          key={action.to}
                          id={`search-option-${action.idx}`}
                          data-search-index={action.idx}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(action.idx)}
                          onClick={() => handleSelectItem(action.to)}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[var(--bg-subtle)] text-[var(--accent)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/60 hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <span className="truncate">{action.label}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Keyboard Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 font-mono text-[10px] text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>Esc Close</span>
              </div>
              <span>AniList + Boutique Search</span>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
