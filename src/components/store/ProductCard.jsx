import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, Heart, ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { formatInrFromPaise } from '../../utils/currency.js';
import { prefersReducedMotion, SHARP_EASE, supportsFinePointer } from '../../utils/motion.js';
import { ProductImage } from './ProductImage.jsx';
import { ProductQuickViewModal } from './ProductQuickViewModal.jsx';

export function ProductCard({ product, priority = false, onQuickView }) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const cardRef = useRef(null);
  const spotRef = useRef(null);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [localQuickViewOpen, setLocalQuickViewOpen] = useState(false);

  const saved = isWishlisted(product.id);
  const inStock = product.stock > 0;

  const handlePointerMove = useCallback((event) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion() || !supportsFinePointer()) {
      return;
    }
    const el = cardRef.current;
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 5.5;
    const rotateX = (0.5 - py) * 5;

    el.style.transform = `perspective(960px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
    if (spotRef.current) {
      spotRef.current.style.background = `radial-gradient(280px circle at ${Math.round(px * 100)}% ${Math.round(py * 100)}%, rgba(255,255,255,0.13), rgba(225,29,46,0.06) 45%, transparent 72%)`;
      spotRef.current.style.opacity = '1';
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (cardRef.current) {
      cardRef.current.style.transform = '';
    }
    if (spotRef.current) {
      spotRef.current.style.opacity = '0';
    }
  }, []);

  const handleAddToCart = async () => {
    if (!inStock || adding) {
      return;
    }
    setAdding(true);
    setFeedback(null);
    try {
      await addItem(product.id, 1);
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1800);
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

  const handleOpenQuickView = () => {
    if (typeof onQuickView === 'function') {
      onQuickView(product);
    } else {
      setLocalQuickViewOpen(true);
    }
  };

  return (
    <>
      <article
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="group relative flex flex-col border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[transform,border-color,box-shadow] duration-300 ease-out will-change-transform hover:border-[var(--accent)]/75 hover:shadow-[0_20px_42px_-22px_rgba(0,0,0,0.42)]"
      >
        {/* Subtle cursor-responsive lighting highlight (zero React re-renders) */}
        <div
          ref={spotRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        />

        <div className="relative overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
          <Link to={`/store/${product.slug}`} className="block">
            <ProductImage
              src={product.imageUrl}
              slug={product.slug}
              alt={product.title}
              title={product.title}
              priority={priority}
              imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.06]"
            />
          </Link>

          <motion.button
            type="button"
            whileTap={{ scale: 0.86 }}
            onClick={handleToggleWishlist}
            disabled={wishlistBusy}
            aria-label={
              saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`
            }
            aria-pressed={saved}
            className={`absolute top-2.5 right-2.5 z-20 inline-flex h-10 w-10 items-center justify-center border transition-colors duration-150 cursor-pointer disabled:opacity-50 ${
              saved
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 text-[var(--text-primary)] backdrop-blur-xs hover:border-[var(--accent)] hover:text-[var(--accent)]'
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

          {/* Quick View Action — slides in smoothly on hover/focus, always reachable on touch */}
          <div className="absolute inset-x-3 bottom-3 z-20 flex justify-end sm:translate-y-2 sm:opacity-0 sm:transition-[opacity,transform] sm:duration-250 sm:ease-out sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100">
            <button
              type="button"
              onClick={handleOpenQuickView}
              aria-label={`Quick view ${product.title}`}
              className="inline-flex min-h-9 items-center gap-1.5 border border-white/25 bg-[#06070b]/84 px-3 py-1.5 font-mono text-[11px] font-medium tracking-wider text-white uppercase backdrop-blur-sm transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quick View</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 flex flex-1 flex-col justify-between p-5">
          <div className="space-y-2">
            <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">
              {product.category} · {product.animeSeries}
            </p>

            <h3 className="font-display text-base font-semibold leading-snug text-[var(--text-primary)]">
              <Link
                to={`/store/${product.slug}`}
                className="hover:text-[var(--accent)] transition-colors duration-150 line-clamp-2"
              >
                {product.title}
              </Link>
            </h3>

            <div className="flex items-baseline justify-between gap-3 pt-1">
              <span className="font-mono text-base font-semibold text-[var(--text-primary)] tabular-nums">
                {formatInrFromPaise(product.pricePaise)}
              </span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  inStock ? 'text-[var(--text-muted)]' : 'text-[var(--danger)]'
                }`}
              >
                {inStock ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14, ease: SHARP_EASE }}
              onClick={handleAddToCart}
              disabled={!inStock || adding}
              className={`relative inline-flex min-h-10 w-full items-center justify-center gap-2 overflow-hidden border px-4 py-2 text-xs font-semibold tracking-wide transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                justAdded
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]'
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {justAdded ? (
                  <motion.span
                    key="added"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: SHARP_EASE }}
                    className="inline-flex items-center gap-2"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Added to Cart
                  </motion.span>
                ) : (
                  <motion.span
                    key="default"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: SHARP_EASE }}
                    className="inline-flex items-center gap-2"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    {adding ? 'Adding…' : inStock ? 'Add to Cart' : 'Out of Stock'}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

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
      </article>

      {!onQuickView ? (
        <ProductQuickViewModal
          product={product}
          isOpen={localQuickViewOpen}
          onClose={() => setLocalQuickViewOpen(false)}
        />
      ) : null}
    </>
  );
}
