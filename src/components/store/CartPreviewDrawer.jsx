import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from '../../context/CartContext.jsx';
import { formatInrFromPaise } from '../../utils/currency.js';
import { CINEMA_EASE } from '../../utils/motion.js';
import { useSmoothScroll } from '../motion/SmoothScrollProvider.jsx';
import { ProductImage } from './ProductImage.jsx';

export function CartPreviewDrawer({ isOpen, onClose }) {
  const { items, itemCount, totalPaise, cartLoading, cartError, updateQuantity, removeItem } =
    useCart();
  const { stopScroll, startScroll } = useSmoothScroll();

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    stopScroll();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      startScroll();
    };
  }, [isOpen, onClose, stopScroll, startScroll]);

  if (typeof document === 'undefined') {
    return null;
  }

  const handleQuantityChange = async (productId, nextQuantity) => {
    if (busyId) {
      return;
    }
    setBusyId(productId);
    setActionError(null);
    try {
      await updateQuantity(productId, nextQuantity);
    } catch (err) {
      setActionError(err?.message || 'Unable to update quantity.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (productId) => {
    if (busyId) {
      return;
    }
    setBusyId(productId);
    setActionError(null);
    try {
      await removeItem(productId);
    } catch (err) {
      setActionError(err?.message || 'Unable to remove item.');
    } finally {
      setBusyId(null);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-preview-heading"
          data-lenis-prevent
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#06070b]/68 backdrop-blur-xs"
          />

          {/* Slide-out Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: CINEMA_EASE }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <h2
                  id="cart-preview-heading"
                  className="font-display text-lg font-bold tracking-tight"
                >
                  Shopping Cart
                </h2>
                <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  ({itemCount})
                </span>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close cart preview"
                className="inline-flex h-9 w-9 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {actionError || cartError ? (
                <p className="mb-4 border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
                  {actionError || cartError}
                </p>
              ) : null}

              {cartLoading && items.length === 0 ? (
                <div className="space-y-4">
                  {[0, 1].map((n) => (
                    <div
                      key={n}
                      className="h-24 animate-pulse border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
                    />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <ShoppingBag
                    className="h-8 w-8 text-[var(--text-muted)] opacity-60"
                    aria-hidden="true"
                  />
                  <p className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                    Your cart is empty
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                    Explore studio figures, hardcover artbooks, apparel, and collector editions in
                    the boutique.
                  </p>
                  <Link
                    to="/store"
                    onClick={onClose}
                    className="mt-6 inline-flex min-h-10 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold tracking-wider text-[var(--accent-ink)] uppercase transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    Browse Store
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  <AnimatePresence initial={false}>
                    {items.map((item) => {
                      const isBusy = busyId === item.productId;
                      const maxAllowed = Math.min(item.stock || 20, 20);
                      return (
                        <motion.li
                          key={item.productId}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 24, height: 0, paddingTop: 0, paddingBottom: 0 }}
                          transition={{ duration: 0.22, ease: CINEMA_EASE }}
                          className="flex gap-3.5 py-4 first:pt-0 overflow-hidden"
                        >
                          <Link
                            to={`/store/${item.slug}`}
                            onClick={onClose}
                            className="h-20 w-20 shrink-0 overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
                          >
                            <ProductImage
                              src={item.imageUrl}
                              slug={item.slug}
                              alt={item.title}
                              title={item.title}
                              aspectClass="h-full w-full"
                            />
                          </Link>

                          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <Link
                                  to={`/store/${item.slug}`}
                                  onClick={onClose}
                                  className="block truncate font-display text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                                >
                                  {item.title}
                                </Link>
                                <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                                  {item.category}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemove(item.productId)}
                                disabled={isBusy}
                                aria-label={`Remove ${item.title} from cart`}
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-[var(--text-muted)] transition-colors hover:text-[var(--danger)] active:scale-95 cursor-pointer disabled:opacity-40"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                              <div className="inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuantityChange(item.productId, item.quantity - 1)
                                  }
                                  disabled={isBusy}
                                  aria-label={`Decrease quantity for ${item.title}`}
                                  className="inline-flex h-9 w-9 items-center justify-center text-[var(--text-primary)] hover:text-[var(--accent)] active:scale-95 cursor-pointer disabled:opacity-40"
                                >
                                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <motion.span
                                  key={item.quantity}
                                  initial={{ scale: 1.25 }}
                                  animate={{ scale: 1 }}
                                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                                  className="min-w-7 text-center font-mono text-xs font-semibold tabular-nums"
                                >
                                  {item.quantity}
                                </motion.span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuantityChange(item.productId, item.quantity + 1)
                                  }
                                  disabled={isBusy || item.quantity >= maxAllowed}
                                  aria-label={`Increase quantity for ${item.title}`}
                                  className="inline-flex h-9 w-9 items-center justify-center text-[var(--text-primary)] hover:text-[var(--accent)] active:scale-95 cursor-pointer disabled:opacity-40"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>

                              <span className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                                {formatInrFromPaise(item.lineTotalPaise)}
                              </span>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 ? (
              <div className="space-y-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Subtotal</span>
                  <span className="font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                    {formatInrFromPaise(totalPaise)}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Simulated demonstration checkout in INR — stock validated live on MongoDB.
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    to="/cart"
                    onClick={onClose}
                    className="inline-flex min-h-11 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Full Cart
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={onClose}
                    className="ah-btn-sheen inline-flex min-h-11 items-center justify-center gap-1.5 bg-[var(--accent)] px-4 text-xs font-semibold tracking-wide text-[var(--accent-ink)] uppercase transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    Checkout
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
