import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getUserSafeErrorMessage } from '../api/client.js';
import { fetchProductBySlug } from '../api/store.js';
import { ProductCard } from '../components/store/ProductCard.jsx';
import { ProductImage } from '../components/store/ProductImage.jsx';
import { Button, Container, SectionHeader, StatePanel } from '../components/ui/index.js';
import { useCart } from '../context/CartContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { formatInrFromPaise } from '../utils/currency.js';

function ProductDetailSkeleton() {
  return (
    <Container className="py-10 sm:py-14">
      <div className="space-y-8 animate-pulse" aria-label="Loading product details">
        <div className="h-4 w-44 bg-[var(--bg-subtle)]" />
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="aspect-[4/3] w-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)]" />
          </div>
          <div className="space-y-6 lg:col-span-5">
            <div className="h-3.5 w-40 bg-[var(--bg-subtle)]" />
            <div className="h-10 w-5/6 bg-[var(--bg-subtle)]" />
            <div className="h-8 w-36 bg-[var(--bg-subtle)]" />
            <div className="h-24 w-full bg-[var(--bg-subtle)]" />
            <div className="h-12 w-full bg-[var(--bg-subtle)]" />
          </div>
        </div>
      </div>
    </Container>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [adding, setAdding] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });

    const controller = new AbortController();
    const requestId = ++requestIdRef.current;
    let active = true;

    Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      setLoading(true);
      setError(null);
      setQuantity(1);
      setFeedback(null);
      setAddedSuccess(false);

      fetchProductBySlug(slug || '', { signal: controller.signal })
        .then((data) => {
          if (requestId !== requestIdRef.current || !active) {
            return;
          }
          setDetail(data);
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name === 'AbortError' || requestId !== requestIdRef.current || !active) {
            return;
          }
          setDetail(null);
          setError({
            status: err?.status || 500,
            message: getUserSafeErrorMessage(err, 'Unable to load product details right now.'),
          });
          setLoading(false);
        });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [slug, reloadToken]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (error || !detail?.product) {
    const isNotFound = error?.status === 404 || error?.status === 400;
    return (
      <Container className="py-14 sm:py-20">
        <div className="max-w-2xl space-y-6">
          <Link
            to="/store"
            className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to merchandise store
          </Link>

          <StatePanel
            variant={isNotFound ? 'empty' : 'error'}
            title={isNotFound ? 'Product not found' : 'Unable to load merchandise item'}
            description={error?.message || 'The requested merchandise item could not be loaded.'}
            action={
              isNotFound ? (
                <Link
                  to="/store"
                  className="inline-flex min-h-10 items-center bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  Browse Storefront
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

  const { product, related = [] } = detail;
  const inStock = product.stock > 0;
  const maxSelectable = Math.min(product.stock, 20);
  const saved = isWishlisted(product.id);

  const handleAddToCart = async () => {
    if (!inStock || adding) {
      return;
    }
    setAdding(true);
    setFeedback(null);
    try {
      await addItem(product.id, quantity);
      setAddedSuccess(true);
      setTimeout(() => setAddedSuccess(false), 2200);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Could not add item to cart.' });
    } finally {
      setAdding(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (wishlistBusy) {
      return;
    }
    setWishlistBusy(true);
    setFeedback(null);
    try {
      await toggleWishlist(product.id);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to update wishlist.' });
    } finally {
      setWishlistBusy(false);
    }
  };

  return (
    <div>
      <section className="border-b border-[var(--border-hairline)]">
        <Container className="py-10 sm:py-14">
          <nav
            aria-label="Breadcrumb"
            className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
          >
            <Link
              to="/store"
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Store
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to={`/store?category=${encodeURIComponent(product.category)}`}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {product.category}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-[var(--text-muted)]">{product.title}</span>
          </nav>

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <ProductImage
                  src={product.imageUrl}
                  slug={product.slug}
                  alt={product.title}
                  title={product.title}
                  aspectClass="aspect-[4/3]"
                  priority
                />
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-8 lg:col-span-5">
              <div className="space-y-6">
                <div className="space-y-2.5">
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    {product.category} · {product.animeSeries}
                  </p>
                  <h1
                    className="font-display font-semibold tracking-tight text-[var(--text-primary)]"
                    style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', lineHeight: 1.12 }}
                  >
                    {product.title}
                  </h1>
                </div>

                <div className="flex items-baseline justify-between gap-4 border-y border-[var(--border-hairline)] py-4">
                  <p className="font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatInrFromPaise(product.pricePaise)}
                  </p>
                  <p
                    className={`font-mono text-xs tabular-nums ${
                      inStock ? 'text-[var(--text-secondary)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {inStock ? `In stock · ${product.stock} available` : 'Currently out of stock'}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {product.description}
                </p>

                <div className="space-y-4 pt-1">
                  {inStock ? (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        Quantity
                      </span>
                      <div className="inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          disabled={quantity <= 1 || adding}
                          aria-label="Decrease quantity"
                          className="inline-flex h-11 w-11 items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-95 cursor-pointer disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <motion.span
                          key={quantity}
                          initial={{ scale: 1.25 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                          className="min-w-12 text-center font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums"
                        >
                          {quantity}
                        </motion.span>
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.min(maxSelectable, q + 1))}
                          disabled={quantity >= maxSelectable || adding}
                          aria-label="Increase quantity"
                          className="inline-flex h-11 w-11 items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-95 cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                      size="lg"
                      onClick={handleAddToCart}
                      disabled={!inStock || adding}
                      className="min-h-12 flex-1"
                    >
                      {addedSuccess ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Added to Cart
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                          {adding ? 'Adding…' : inStock ? 'Add to Cart' : 'Out of Stock'}
                        </>
                      )}
                    </Button>

                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={handleToggleWishlist}
                      disabled={wishlistBusy}
                      aria-pressed={saved}
                      className="min-h-12"
                    >
                      <motion.span
                        key={saved ? 'saved' : 'unsaved'}
                        initial={saved ? { scale: 0.65 } : { scale: 1 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 560, damping: 18 }}
                        className="inline-flex items-center"
                      >
                        <Heart
                          className={`h-4 w-4 ${saved ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`}
                          aria-hidden="true"
                        />
                      </motion.span>
                      {saved ? 'Saved' : 'Wishlist'}
                    </Button>
                  </div>

                  {addedSuccess ? (
                    <p className="text-xs text-[var(--text-secondary)]">
                      Item added to your cart.{' '}
                      <Link
                        to="/cart"
                        className="font-medium text-[var(--accent)] underline underline-offset-4"
                      >
                        View shopping cart
                      </Link>
                    </p>
                  ) : null}

                  {feedback ? (
                    <p
                      role="alert"
                      className={`text-xs leading-relaxed ${
                        feedback.type === 'error'
                          ? 'text-[var(--danger)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {feedback.message}
                      {feedback.type === 'auth' ? (
                        <>
                          {' '}
                          <Link
                            to="/login"
                            className="font-medium text-[var(--accent)] underline underline-offset-4"
                          >
                            Sign in
                          </Link>
                        </>
                      ) : null}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-4 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--text-muted)]">
                {product.malId ? (
                  <Link
                    to={`/anime/${product.malId}`}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                  >
                    Explore related anime entry
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}

                <p className="leading-relaxed">
                  Fictional demonstration item created for AnimeHub portfolio testing. Prices are
                  authoritative in INR paise on the server; no real payment or shipping is
                  processed.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {related.length > 0 ? (
        <section>
          <Container className="py-12 sm:py-16">
            <SectionHeader
              eyebrow={product.category}
              title="More in this Category"
              description="Additional demonstration items from the same collection."
            />

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.slice(0, 3).map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}
    </div>
  );
}
