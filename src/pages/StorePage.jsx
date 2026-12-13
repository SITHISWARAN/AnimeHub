import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RefreshCw, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { getUserSafeErrorMessage } from '../api/client.js';
import { fetchProducts } from '../api/store.js';
import { ProductCard } from '../components/store/ProductCard.jsx';
import { ProductGridSkeleton } from '../components/store/ProductGridSkeleton.jsx';
import { Button, Container, SectionHeader, StatePanel } from '../components/ui/index.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { CINEMA_EASE } from '../utils/motion.js';

const DEFAULT_CATEGORIES = ['Figures', 'Artbooks', 'Apparel', 'Soundtracks', 'Accessories'];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest Arrivals' },
];

export function StorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const urlCategory = searchParams.get('category') || '';
  const urlSort = searchParams.get('sort') || 'featured';
  const urlPage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setSearchInput(urlQuery);
  }

  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);

  const [catalog, setCatalog] = useState({
    items: [],
    categories: DEFAULT_CATEGORIES,
    pagination: { page: 1, limit: 12, totalItems: 0, totalPages: 1, hasNextPage: false },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (debouncedSearch === urlQuery) {
      return;
    }
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch) {
      next.set('q', debouncedSearch);
    } else {
      next.delete('q');
    }
    next.delete('page');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, urlQuery, searchParams, setSearchParams]);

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

      fetchProducts(
        {
          category: urlCategory || undefined,
          q: urlQuery || undefined,
          sort: urlSort || 'featured',
          page: urlPage,
          limit: 12,
        },
        { signal: controller.signal }
      )
        .then((data) => {
          if (requestId !== requestIdRef.current || !active) {
            return;
          }
          setCatalog(data);
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name === 'AbortError' || requestId !== requestIdRef.current || !active) {
            return;
          }
          setError(
            getUserSafeErrorMessage(err, 'Unable to load merchandise catalog right now.')
          );
          setLoading(false);
        });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [urlCategory, urlQuery, urlSort, urlPage, reloadToken]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value && !(key === 'sort' && value === 'featured')) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete('page');
    setSearchParams(next);
  };

  const handlePageChange = (targetPage) => {
    const next = new URLSearchParams(searchParams);
    if (targetPage <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(targetPage));
    }
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const categories = catalog.categories?.length ? catalog.categories : DEFAULT_CATEGORIES;
  const hasActiveFilters = Boolean(urlCategory || urlQuery || (urlSort && urlSort !== 'featured'));

  return (
    <div>
      <section className="border-b border-[var(--border-hairline)]">
        <Container className="py-12 sm:py-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeader
              eyebrow="Tokyo Boutique · INR Catalog"
              title="Collector Merchandise"
              description="Curated studio-grade figures, artbooks, heavyweight apparel, soundtracks, and desk objects stored in MongoDB."
            />

            <p className="max-w-sm border-l-2 border-[var(--border-strong)] pl-4 text-xs leading-relaxed text-[var(--text-muted)]">
              Demonstration storefront for portfolio evaluation. All items, inventory counts, and
              INR prices are fictional demonstration records; no real payments or shipping occur.
            </p>
          </div>

          <div className="mt-10 space-y-5">
            <div className="grid gap-4 md:grid-cols-12">
              <div className="relative md:col-span-7 lg:col-span-8">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-label="Search merchandise"
                  placeholder="Search figures, artbooks, vinyl, or series…"
                  className="w-full min-h-11 border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-10 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]"
                />
                {searchInput ? (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear search query"
                    className="absolute top-1/2 right-2.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="md:col-span-5 lg:col-span-4">
                <label htmlFor="store-sort" className="sr-only">
                  Sort merchandise
                </label>
                <select
                  id="store-sort"
                  value={urlSort}
                  onChange={(e) => updateFilter('sort', e.target.value)}
                  className="w-full min-h-11 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] cursor-pointer"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      Sort: {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Merchandise categories"
              className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!urlCategory}
                onClick={() => updateFilter('category', '')}
                className={`min-h-10 border px-3.5 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  !urlCategory
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Categories
              </button>

              {categories.map((category) => {
                const active = urlCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => updateFilter('category', category)}
                    className={`min-h-10 border px-3.5 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-auto text-xs font-medium text-[var(--text-muted)] underline underline-offset-4 hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Reset filters
                </button>
              ) : null}
            </div>
          </div>
        </Container>
      </section>

      <section>
        <Container className="py-12 sm:py-14">
          {!loading && !error ? (
            <div className="mb-8 flex items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
              <p className="font-mono tabular-nums">
                Showing {catalog.items.length} of {catalog.pagination.totalItems}{' '}
                {catalog.pagination.totalItems === 1 ? 'item' : 'items'}
                {urlCategory ? ` in ${urlCategory}` : ''}
                {urlQuery ? ` matching “${urlQuery}”` : ''}
              </p>
              {catalog.pagination.totalPages > 1 ? (
                <p className="font-mono tabular-nums">
                  Page {catalog.pagination.page} of {catalog.pagination.totalPages}
                </p>
              ) : null}
            </div>
          ) : null}

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <StatePanel
              variant="error"
              title="Merchandise catalog unavailable"
              description={error}
              action={
                <Button variant="secondary" onClick={() => setReloadToken((n) => n + 1)}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Try again
                </Button>
              }
            />
          ) : catalog.items.length === 0 ? (
            <StatePanel
              variant="empty"
              title="No merchandise matches your filters"
              description="Try clearing your search term or selecting a different category."
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Show all merchandise
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {catalog.items.map((product, index) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.34,
                      delay: Math.min((index % 6) * 0.045, 0.24),
                      ease: CINEMA_EASE,
                    }}
                  >
                    <ProductCard product={product} priority={index < 3} />
                  </motion.div>
                ))}
              </div>

              {catalog.pagination.totalPages > 1 ? (
                <nav
                  aria-label="Catalog pagination"
                  className="mt-12 flex items-center justify-between border-t border-[var(--border-hairline)] pt-6"
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={catalog.pagination.page <= 1}
                    onClick={() => handlePageChange(catalog.pagination.page - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </Button>

                  <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    Page {catalog.pagination.page} / {catalog.pagination.totalPages}
                  </span>

                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!catalog.pagination.hasNextPage}
                    onClick={() => handlePageChange(catalog.pagination.page + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </nav>
              ) : null}
            </>
          )}
        </Container>
      </section>
    </div>
  );
}
