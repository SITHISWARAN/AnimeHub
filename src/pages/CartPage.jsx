import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, RefreshCw, ShoppingBag, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ProductImage } from '../components/store/ProductImage.jsx';
import { Button, Container, SectionHeader, StatePanel } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatInrFromPaise } from '../utils/currency.js';
import { CINEMA_EASE } from '../utils/motion.js';

export function CartPage() {
  const { isAuthenticated } = useAuth();
  const {
    cart,
    items,
    itemCount,
    totalPaise,
    cartLoading,
    cartError,
    updateQuantity,
    removeItem,
    refreshCart,
  } = useCart();

  const [busyProductId, setBusyProductId] = useState(null);
  const [rowError, setRowError] = useState(null);

  const handleQuantityChange = async (productId, nextQty) => {
    setBusyProductId(productId);
    setRowError(null);
    try {
      await updateQuantity(productId, nextQty);
    } catch (err) {
      setRowError({ productId, message: err?.message || 'Unable to update quantity.' });
    } finally {
      setBusyProductId(null);
    }
  };

  const handleRemove = async (productId) => {
    setBusyProductId(productId);
    setRowError(null);
    try {
      await removeItem(productId);
    } catch (err) {
      setRowError({ productId, message: err?.message || 'Unable to remove item.' });
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <Container className="py-12 sm:py-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          eyebrow="Shopping Cart · INR"
          title="Your Bag"
          description={
            isAuthenticated
              ? 'Synced to your AnimeHub MongoDB account with authoritative server-calculated INR totals.'
              : 'Guest cart stored locally with live MongoDB stock and INR pricing. Sign in anytime to merge it into your account.'
          }
        />

        {items.length > 0 ? (
          <Link
            to="/store"
            className="text-xs font-medium text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
          >
            Continue browsing store
          </Link>
        ) : null}
      </div>

      {!isAuthenticated && items.length > 0 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5 text-xs text-[var(--text-secondary)]">
          <span>
            Browsing as a guest. Sign in to merge these items into your MongoDB account and sync
            across devices.
          </span>
          <Link
            to="/login"
            state={{ from: '/cart' }}
            className="font-semibold text-[var(--accent)] underline underline-offset-4"
          >
            Sign in &amp; sync cart
          </Link>
        </div>
      ) : null}

      {cart.adjusted ? (
        <div className="mt-4 border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-5 py-3 text-xs text-[var(--text-secondary)]">
          Some cart quantities were adjusted to match current MongoDB inventory availability.
        </div>
      ) : null}

      <div className="mt-10">
        {cartLoading ? (
          <div className="grid gap-8 lg:grid-cols-12 animate-pulse" aria-label="Loading cart">
            <div className="space-y-4 lg:col-span-8">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-32 border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                />
              ))}
            </div>
            <div className="lg:col-span-4">
              <div className="h-56 border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
            </div>
          </div>
        ) : cartError ? (
          <StatePanel
            variant="error"
            title="Unable to load shopping cart"
            description={cartError}
            action={
              <Button variant="secondary" onClick={() => refreshCart()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            }
          />
        ) : items.length === 0 ? (
          <StatePanel
            variant="empty"
            title="Your shopping cart is empty"
            description="Explore the Tokyo boutique demonstration storefront to add figures, artbooks, apparel, vinyl, and accessories."
            action={
              <Link
                to="/store"
                className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Browse Storefront
              </Link>
            }
          />
        ) : (
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-8">
              <AnimatePresence initial={false}>
                {items.map((item) => {
                  const isBusy = busyProductId === item.productId;
                  const maxAllowed = Math.min(item.stock, 20);

                  return (
                    <motion.div
                      key={item.productId}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24, height: 0, paddingTop: 0, paddingBottom: 0 }}
                      transition={{ duration: 0.24, ease: CINEMA_EASE }}
                      className="grid gap-4 p-4 sm:gap-5 sm:p-5 sm:grid-cols-12 sm:items-center overflow-hidden"
                    >
                      <Link
                        to={`/store/${item.slug}`}
                        className="block border border-[var(--border-hairline)] sm:col-span-3"
                      >
                        <ProductImage
                          src={item.imageUrl}
                          slug={item.slug}
                          alt={item.title}
                          title={item.title}
                          aspectClass="aspect-[4/3]"
                        />
                      </Link>

                      <div className="space-y-2 sm:col-span-6">
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          {item.category} · {item.animeSeries}
                        </p>
                        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                          <Link
                            to={`/store/${item.slug}`}
                            className="hover:text-[var(--accent)] transition-colors"
                          >
                            {item.title}
                          </Link>
                        </h2>
                        <p className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                          {formatInrFromPaise(item.pricePaise)} each · {item.stock} in stock
                        </p>

                        {rowError?.productId === item.productId ? (
                          <p role="alert" className="text-xs text-[var(--danger)]">
                            {rowError.message}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-row items-center justify-between gap-3 sm:col-span-3 sm:flex-col sm:items-end">
                        <p className="font-mono text-base font-semibold text-[var(--text-primary)] tabular-nums">
                          {formatInrFromPaise(item.lineTotalPaise)}
                        </p>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                              aria-label={`Decrease quantity for ${item.title}`}
                              className="inline-flex h-10 w-10 items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-95 cursor-pointer disabled:opacity-40"
                            >
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <motion.span
                              key={item.quantity}
                              initial={{ scale: 1.25 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                              className="min-w-8 text-center font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums"
                            >
                              {item.quantity}
                            </motion.span>
                            <button
                              type="button"
                              disabled={isBusy || item.quantity >= maxAllowed}
                              onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                              aria-label={`Increase quantity for ${item.title}`}
                              className="inline-flex h-10 w-10 items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-95 cursor-pointer disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRemove(item.productId)}
                            aria-label={`Remove ${item.title} from cart`}
                            className="inline-flex h-10 w-10 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)] active:scale-95 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            <aside className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-6 lg:col-span-4">
              <div>
                <p className="font-mono text-xs text-[var(--text-muted)]">Order Summary</p>
                <h2 className="mt-1 font-display text-lg font-semibold text-[var(--text-primary)]">
                  Authoritative INR Total
                </h2>
              </div>

              <dl className="space-y-3 border-y border-[var(--border-hairline)] py-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--text-secondary)]">Items ({itemCount})</dt>
                  <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                    {formatInrFromPaise(totalPaise)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--text-secondary)]">Demonstration Delivery</dt>
                  <dd className="font-mono text-xs text-[var(--text-muted)]">Included (Demo)</dd>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-base font-semibold">
                  <dt className="text-[var(--text-primary)]">Total</dt>
                  <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                    {formatInrFromPaise(totalPaise)}
                  </dd>
                </div>
              </dl>

              <div className="space-y-3">
                <Link
                  to="/checkout"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Proceed to Simulated Checkout
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  Simulated demonstration checkout only — no real payment credentials or shipping
                  charges are collected.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </Container>
  );
}
