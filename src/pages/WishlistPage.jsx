import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, RefreshCw, ShoppingBag, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ProductImage } from '../components/store/ProductImage.jsx';
import { ProductGridSkeleton } from '../components/store/ProductGridSkeleton.jsx';
import { Button, Container, SectionHeader, StatePanel } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { formatInrFromPaise } from '../utils/currency.js';
import { CINEMA_EASE } from '../utils/motion.js';

export function WishlistPage() {
  const { isAuthenticated, authLoading } = useAuth();
  const {
    items,
    wishlistLoading,
    wishlistError,
    removeItem,
    moveToCart,
    refreshWishlist,
  } = useWishlist();

  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const handleMoveToCart = async (item) => {
    if (item.stock <= 0 || busyId) {
      return;
    }
    setBusyId(item.id);
    setFeedback(null);
    try {
      await moveToCart(item.id);
      setFeedback({
        type: 'success',
        message: `Moved “${item.title}” to your shopping cart.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to move item to cart.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (item) => {
    if (busyId) {
      return;
    }
    setBusyId(item.id);
    setFeedback(null);
    try {
      await removeItem(item.id);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to remove item from wishlist.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Container className="py-12 sm:py-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          eyebrow={isAuthenticated ? 'Saved Collection · MongoDB' : 'Saved Collection · Local'}
          title="Wishlist"
          description={
            isAuthenticated
              ? 'Keep track of demonstration collectibles saved to your AnimeHub account and move them directly into your cart.'
              : 'Saved locally on this device with live MongoDB stock and INR pricing. Sign in anytime to merge and sync across devices.'
          }
        />

        {items.length > 0 ? (
          <Link
            to="/store"
            className="text-xs font-medium text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
          >
            Browse more merchandise
          </Link>
        ) : null}
      </div>

      {!authLoading && !isAuthenticated && items.length > 0 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5 text-xs text-[var(--text-secondary)]">
          <span>
            Saved on this device as a guest. Sign in to merge these items into your MongoDB account
            automatically.
          </span>
          <Link
            to="/login"
            state={{ from: '/wishlist' }}
            className="font-semibold text-[var(--accent)] underline underline-offset-4"
          >
            Sign in &amp; sync wishlist
          </Link>
        </div>
      ) : null}

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-6 flex flex-wrap items-center justify-between gap-3 border px-5 py-3.5 text-xs ${
            feedback.type === 'error'
              ? 'border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
          }`}
        >
          <span>{feedback.message}</span>
          {feedback.type === 'success' ? (
            <Link
              to="/cart"
              className="font-semibold text-[var(--accent)] underline underline-offset-4"
            >
              Open cart
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="mt-10">
        {authLoading || wishlistLoading ? (
          <ProductGridSkeleton count={3} />
        ) : wishlistError ? (
          <StatePanel
            variant="error"
            title="Unable to load wishlist"
            description={wishlistError}
            action={
              <Button variant="secondary" onClick={() => refreshWishlist()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            }
          />
        ) : items.length === 0 ? (
          <StatePanel
            variant="empty"
            title="No saved items yet"
            description="Tap the heart icon on any storefront item to build your personal demonstration collection — works for guests and signed-in members."
            action={
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/store"
                  className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  Explore Storefront
                </Link>
                {!isAuthenticated ? (
                  <Link
                    to="/login"
                    state={{ from: '/wishlist' }}
                    className="inline-flex min-h-11 items-center border border-[var(--border-strong)] px-5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    Sign in
                  </Link>
                ) : null}
              </div>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence initial={false}>
              {items.map((item, idx) => {
                const isBusy = busyId === item.id;
                const inStock = item.stock > 0;

                return (
                  <motion.article
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{
                      duration: 0.26,
                      delay: Math.min(idx * 0.04, 0.2),
                      ease: CINEMA_EASE,
                    }}
                    className="flex flex-col border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  >
                    <Link
                      to={`/store/${item.slug}`}
                      className="block border-b border-[var(--border-hairline)]"
                    >
                      <ProductImage
                        src={item.imageUrl}
                        slug={item.slug}
                        alt={item.title}
                        title={item.title}
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div className="space-y-2">
                        <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                          {item.category} · {item.animeSeries}
                        </p>
                        <h2 className="font-display text-base font-semibold leading-snug text-[var(--text-primary)]">
                          <Link
                            to={`/store/${item.slug}`}
                            className="hover:text-[var(--accent)] transition-colors line-clamp-2"
                          >
                            {item.title}
                          </Link>
                        </h2>
                        <div className="flex items-baseline justify-between gap-3 pt-1">
                          <span className="font-mono text-base font-medium text-[var(--text-primary)] tabular-nums">
                            {formatInrFromPaise(item.pricePaise)}
                          </span>
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              inStock ? 'text-[var(--text-muted)]' : 'text-[var(--danger)]'
                            }`}
                          >
                            {inStock ? `${item.stock} in stock` : 'Out of stock'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={!inStock || isBusy}
                          onClick={() => handleMoveToCart(item)}
                          className="min-h-11 flex-1"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                          {isBusy ? 'Updating…' : inStock ? 'Move to Cart' : 'Out of Stock'}
                        </Button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemove(item)}
                          aria-label={`Remove ${item.title} from wishlist`}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)] active:scale-95 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </Container>
  );
}

