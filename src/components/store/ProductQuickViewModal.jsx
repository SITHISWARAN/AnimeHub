import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Heart, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { formatInrFromPaise } from '../../utils/currency.js';
import { CINEMA_EASE, SHARP_EASE } from '../../utils/motion.js';
import { useSmoothScroll } from '../motion/SmoothScrollProvider.jsx';
import { ProductImage } from './ProductImage.jsx';

export function ProductQuickViewModal({ product, isOpen, onClose }) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { stopScroll, startScroll } = useSmoothScroll();

  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);

  const [prevProductId, setPrevProductId] = useState(product?.id || null);
  if ((product?.id || null) !== prevProductId) {
    setPrevProductId(product?.id || null);
    setQuantity(1);
    setJustAdded(false);
    setFeedback(null);
  }

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    previousFocusRef.current = document.activeElement;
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
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose, stopScroll, startScroll]);

  if (typeof document === 'undefined') {
    return null;
  }

  const inStock = Boolean(product && product.stock > 0);
  const maxQty = product ? Math.max(1, Math.min(product.stock || 0, 20)) : 1;
  const saved = product ? isWishlisted(product.id) : false;

  const handleAddToCart = async () => {
    if (!product || !inStock || adding) {
      return;
    }
    setAdding(true);
    setFeedback(null);
    try {
      await addItem(product.id, quantity);
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1800);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Could not add item to cart.' });
    } finally {
      setAdding(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!product || wishlistBusy) {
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

  return createPortal(
    <AnimatePresence>
      {isOpen && product ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-product-title"
          data-lenis-prevent
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#06070b]/75 backdrop-blur-sm"
          />

          {/* Dialog Panel (Bottom Sheet on mobile, Centered Modal on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.985 }}
            transition={{ duration: 0.28, ease: CINEMA_EASE }}
            className="relative z-10 grid max-h-[92svh] w-full max-w-4xl overflow-y-auto border-t border-[var(--border-strong)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] text-[var(--text-primary)] shadow-2xl sm:max-h-[90vh] sm:border sm:pb-0 md:grid-cols-12"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="absolute top-3 right-3 z-20 inline-flex h-11 w-11 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-surface)]/92 text-[var(--text-primary)] backdrop-blur-xs transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] active:scale-95 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Left: Studio Product Image */}
            <div className="relative border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] md:col-span-6 md:border-r md:border-b-0">
              <ProductImage
                src={product.imageUrl}
                slug={product.slug}
                alt={product.title}
                title={product.title}
                aspectClass="aspect-[4/3] sm:aspect-square md:h-full"
                priority
              />
            </div>

            {/* Right: Contiguous Purchase & Dossier Panel */}
            <div className="flex flex-col justify-between gap-6 p-5 sm:p-8 md:col-span-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 pr-10 font-mono text-xs text-[var(--text-muted)]">
                  <span className="font-medium text-[var(--accent)] uppercase tracking-wider">
                    {product.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  {product.malId ? (
                    <Link
                      to={`/anime/${product.malId}`}
                      onClick={onClose}
                      className="hover:text-[var(--accent)] transition-colors"
                    >
                      {product.animeSeries}
                    </Link>
                  ) : (
                    <span>{product.animeSeries}</span>
                  )}
                </div>

                <h2
                  id="quick-view-product-title"
                  className="font-display text-2xl font-extrabold leading-tight tracking-tight text-[var(--text-primary)] sm:text-3xl"
                >
                  {product.title}
                </h2>

                <div className="flex items-baseline justify-between gap-4 border-y border-[var(--border-hairline)] py-3.5">
                  <span className="font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatInrFromPaise(product.pricePaise)}
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      inStock ? 'text-[var(--text-secondary)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {inStock ? `${product.stock} in stock` : 'Out of stock'}
                  </span>
                </div>

                {product.description ? (
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {product.description}
                  </p>
                ) : null}
              </div>

              <div className="space-y-4">
                {inStock ? (
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs text-[var(--text-muted)] uppercase tracking-wider">
                      Quantity
                    </span>
                    <div className="inline-flex items-center border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        aria-label="Decrease quantity"
                        className="inline-flex h-11 w-11 items-center justify-center text-[var(--text-primary)] transition-colors hover:text-[var(--accent)] active:scale-95 disabled:opacity-35 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <motion.span
                        key={quantity}
                        initial={{ scale: 1.25 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                        className="min-w-10 text-center font-mono text-sm font-semibold tabular-nums"
                      >
                        {quantity}
                      </motion.span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                        disabled={quantity >= maxQty}
                        aria-label="Increase quantity"
                        className="inline-flex h-11 w-11 items-center justify-center text-[var(--text-primary)] transition-colors hover:text-[var(--accent)] active:scale-95 disabled:opacity-35 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="flex items-stretch gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    transition={{ duration: 0.14, ease: SHARP_EASE }}
                    onClick={handleAddToCart}
                    disabled={!inStock || adding}
                    className="ah-btn-sheen inline-flex min-h-12 flex-1 items-center justify-center gap-2 bg-[var(--accent)] px-5 py-3 text-xs font-semibold tracking-wider text-[var(--accent-ink)] uppercase transition-colors hover:bg-[var(--accent-hover)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {justAdded ? (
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
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={handleToggleWishlist}
                    disabled={wishlistBusy}
                    aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                    aria-pressed={saved}
                    className={`inline-flex h-12 w-12 shrink-0 items-center justify-center border transition-colors cursor-pointer disabled:opacity-50 ${
                      saved
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                    }`}
                  >
                    <motion.span
                      key={saved ? 'saved' : 'unsaved'}
                      initial={saved ? { scale: 0.65 } : { scale: 1 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 560, damping: 18 }}
                      className="inline-flex items-center justify-center"
                    >
                      <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
                    </motion.span>
                  </motion.button>
                </div>

                {feedback ? (
                  <p className="text-xs leading-snug text-[var(--text-secondary)]">
                    <span className={feedback.type === 'error' ? 'text-[var(--danger)]' : ''}>
                      {feedback.message}
                    </span>
                    {feedback.type === 'auth' ? (
                      <>
                        {' '}
                        <Link
                          to="/login"
                          onClick={onClose}
                          className="font-semibold text-[var(--accent)] underline underline-offset-4"
                        >
                          Sign in
                        </Link>
                      </>
                    ) : null}
                  </p>
                ) : null}

                <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    Simulated INR portfolio checkout
                  </span>
                  <Link
                    to={`/store/${product.slug}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                  >
                    Full Product Page
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
