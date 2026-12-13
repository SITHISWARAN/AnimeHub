import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  Heart,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { formatInrFromPaise } from '../../utils/currency.js';
import {
  CINEMA_EASE,
  prefersReducedMotion,
  SHARP_EASE,
  supportsFinePointer,
} from '../../utils/motion.js';
import { ProductCard } from '../store/ProductCard.jsx';
import { ProductGridSkeleton } from '../store/ProductGridSkeleton.jsx';
import { ProductImage } from '../store/ProductImage.jsx';
import { ProductQuickViewModal } from '../store/ProductQuickViewModal.jsx';
import { Button, Container, StatePanel } from '../ui/index.js';
import { MagneticButton } from '../ui/MagneticButton.jsx';

const STORE_CATEGORIES = [
  { label: 'Figures', jp: 'フィギュア', to: '/store?category=Figures' },
  { label: 'Artbooks', jp: '画集', to: '/store?category=Artbooks' },
  { label: 'Apparel', jp: 'アパレル', to: '/store?category=Apparel' },
  { label: 'Soundtracks', jp: '音楽盤', to: '/store?category=Soundtracks' },
  { label: 'Accessories', jp: '小物', to: '/store?category=Accessories' },
];

function SpotlightGalleryPiece({ product, onQuickView }) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const pieceRef = useRef(null);
  const spotRef = useRef(null);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handlePointerMove = useCallback((event) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion() || !supportsFinePointer()) {
      return;
    }
    const el = pieceRef.current;
    if (!el || !spotRef.current) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
    spotRef.current.style.background = `radial-gradient(420px circle at ${x}% ${y}%, rgba(255,255,255,0.12), rgba(225,29,46,0.06) 45%, transparent 72%)`;
    spotRef.current.style.opacity = '1';
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (spotRef.current) {
      spotRef.current.style.opacity = '0';
    }
  }, []);

  if (!product) {
    return null;
  }

  const saved = isWishlisted(product.id);
  const inStock = product.stock > 0;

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

  return (
    <motion.article
      ref={pieceRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.65, ease: CINEMA_EASE }}
      className="group relative grid overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[border-color,box-shadow] duration-300 hover:border-[var(--accent)]/80 hover:shadow-[0_24px_52px_-26px_rgba(0,0,0,0.42)] lg:grid-cols-12"
    >
      {/* Subtle studio cursor lighting across the featured collector card (zero React re-renders) */}
      <div
        ref={spotRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
      />

      {/* Left: Studio Product Showcase */}
      <div className="relative overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] lg:col-span-7 lg:border-r lg:border-b-0">
        <Link to={`/store/${product.slug}`} className="block h-full">
          <ProductImage
            src={product.imageUrl}
            slug={product.slug}
            alt={product.title}
            title={product.title}
            aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[410px]"
            priority
            imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.055]"
          />
        </Link>

        <span className="pointer-events-none absolute top-4 left-4 z-20 bg-[#06070b]/85 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-[#ff6b79] uppercase">
          01 · Signature Edition
        </span>

        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          onClick={handleToggleWishlist}
          disabled={wishlistBusy}
          aria-label={
            saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`
          }
          aria-pressed={saved}
          className={`absolute top-4 right-4 z-20 inline-flex h-11 w-11 items-center justify-center border transition-colors duration-150 cursor-pointer disabled:opacity-50 ${
            saved
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'border-white/25 bg-[#06070b]/75 text-white backdrop-blur-sm hover:border-[#e11d2e] hover:text-[#ff6b79]'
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

        <div className="absolute right-4 bottom-4 z-20">
          <button
            type="button"
            onClick={() => onQuickView?.(product)}
            aria-label={`Quick view ${product.title}`}
            className="inline-flex min-h-10 items-center gap-1.5 border border-white/25 bg-[#06070b]/84 px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-wider text-white uppercase backdrop-blur-sm transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick View</span>
          </button>
        </div>
      </div>

      {/* Right: Collector dossier & direct cart interaction */}
      <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5 lg:p-9">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
              {product.category}
            </span>
            <span
              className={`font-mono text-xs tabular-nums ${
                inStock ? 'text-[var(--text-muted)]' : 'text-[var(--danger)]'
              }`}
            >
              {inStock ? `${product.stock} in stock` : 'Out of stock'}
            </span>
          </div>

          <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-[var(--text-primary)] sm:text-3xl">
            <Link
              to={`/store/${product.slug}`}
              className="transition-colors duration-150 hover:text-[var(--accent)]"
            >
              {product.title}
            </Link>
          </h3>

          <p className="font-mono text-xs text-[var(--text-muted)]">
            Inspired by {product.animeSeries}
          </p>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-4">
            {product.description}
          </p>
        </div>

        <div className="space-y-4 border-t border-[var(--border-hairline)] pt-5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
              {formatInrFromPaise(product.pricePaise)}
            </span>
            <Link
              to={`/store/${product.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase transition-colors hover:text-[var(--accent)]"
            >
              Full Dossier
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={handleAddToCart}
            disabled={!inStock || adding}
            className="ah-btn-sheen inline-flex min-h-12 w-full items-center justify-center gap-2 border border-transparent bg-[var(--accent)] px-5 py-3 text-xs font-semibold tracking-wider text-[var(--accent-ink)] uppercase transition-colors duration-200 hover:bg-[var(--accent-hover)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <AnimatePresence mode="wait" initial={false}>
              {justAdded ? (
                <motion.span
                  key="spot-added"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: SHARP_EASE }}
                  className="inline-flex items-center gap-2"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Added to Cart
                </motion.span>
              ) : (
                <motion.span
                  key="spot-default"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: SHARP_EASE }}
                  className="inline-flex items-center gap-2"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  {adding ? 'Adding…' : inStock ? 'Add Edition to Cart' : 'Out of Stock'}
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
                    className="font-semibold text-[var(--accent)] underline underline-offset-4"
                  >
                    Sign in
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>
    </motion.article>
  );
}

export function BoutiqueShowcaseSection({
  products = [],
  totalCount = 0,
  loading = false,
  error = null,
  onRetry,
}) {
  const bannerRef = useRef(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Subtle scroll-linked parallax on the Tokyo Collector Boutique editorial photography
  const { scrollYProgress } = useScroll({
    target: bannerRef,
    offset: ['start end', 'end start'],
  });
  const bannerY = useTransform(scrollYProgress, [0, 1], ['-7%', '7%']);
  const bannerScale = useTransform(scrollYProgress, [0, 1], [1.1, 1.02]);

  const spotlightProduct = products[0] || null;
  const remainingProducts = products.length > 1 ? products.slice(1, 7) : [];

  return (
    <div>
      {/* PART A: Full-Bleed Scroll-Linked Tokyo Collector Boutique Banner */}
      <section
        ref={bannerRef}
        aria-label="AnimeHub Collector Boutique Introduction"
        className="relative overflow-hidden border-b border-[var(--border-hairline)] bg-[#06070b] text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-12 inset-x-0 overflow-hidden"
        >
          <motion.img
            style={{ y: bannerY, scale: bannerScale }}
            src="/images/editorial/store-editorial-banner.webp"
            alt="Minimalist Tokyo anime collector gallery with illuminated figures and hardcover artbooks"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center will-change-transform"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06070b]/96 via-[#06070b]/80 to-[#06070b]/42" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06070b] via-transparent to-[#06070b]/55" />
        </div>

        <Container className="relative z-10 py-14 sm:py-18 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, ease: CINEMA_EASE }}
              className="space-y-5 lg:col-span-7"
            >
              <div className="flex items-center gap-3.5">
                <span className="h-[2px] w-8 bg-[#e11d2e]" aria-hidden="true" />
                <span className="font-mono text-xs font-medium tracking-[0.22em] text-[#ff6b79] uppercase">
                  東京収集庫 · Tokyo Collector Boutique
                </span>
              </div>

              <h2 className="font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Curated Studio Editions,
                <br />
                <span className="text-white/75">Built for Collectors</span>
              </h2>

              <p className="max-w-xl text-sm leading-relaxed text-white/78 sm:text-base">
                Explore scale figures, hardcover artbooks, apparel, vinyl soundtracks, and
                collector desk pieces — backed by live MongoDB inventory, member wishlists, and
                transparent INR pricing.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <MagneticButton to="/store" variant="primary">
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>Browse Store</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </MagneticButton>

                {totalCount > 0 ? (
                  <span className="font-mono text-xs tracking-wider text-white/65 tabular-nums uppercase">
                    {totalCount} Live Editions · INR
                  </span>
                ) : null}
              </div>
            </motion.div>

            {/* Right: Architectural Department Index */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, delay: 0.1, ease: CINEMA_EASE }}
              className="lg:col-span-5"
            >
              <div className="border border-white/15 bg-[#08090d]/76 p-6 backdrop-blur-md">
                <p className="font-mono text-[11px] font-medium tracking-[0.2em] text-white/55 uppercase">
                  Department Index
                </p>
                <ul className="mt-4 divide-y divide-white/10">
                  {STORE_CATEGORIES.map((category) => (
                    <li key={category.label}>
                      <Link
                        to={category.to}
                        className="group flex items-center justify-between py-2.5 text-sm font-medium text-white/90 transition-colors hover:text-[#ff6b79]"
                      >
                        <span className="flex items-baseline gap-3">
                          <span className="font-display text-base font-bold">{category.label}</span>
                          <span className="font-mono text-[11px] text-white/45">{category.jp}</span>
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 text-white/45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ff6b79]"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </div>
        </Container>
      </section>

      {/* PART B: Live MongoDB Asymmetric Collector Lookbook */}
      <section aria-label="Featured Collector Merchandise">
        <Container className="py-12 sm:py-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.58, ease: CINEMA_EASE }}
            className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-7 bg-[var(--accent)]" aria-hidden="true" />
                <span className="font-mono text-xs font-medium tracking-[0.2em] text-[var(--accent)] uppercase">
                  Live MongoDB Catalog · INR{totalCount > 0 ? ` · ${totalCount} Items` : ''}
                </span>
              </div>
              <h2 className="font-display text-3xl font-extrabold leading-[1.02] tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl">
                Featured Collector Pieces
              </h2>
            </div>

            <Link
              to="/store"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] whitespace-nowrap transition-colors"
            >
              Browse Full Storefront
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </motion.div>

          <div className="mt-10">
            {loading ? (
              <ProductGridSkeleton count={6} />
            ) : error ? (
              <StatePanel
                variant="error"
                title="Merchandise showcase temporarily unavailable"
                description={error}
                action={
                  <Button variant="secondary" onClick={onRetry}>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Retry Storefront
                  </Button>
                }
              />
            ) : spotlightProduct || remainingProducts.length > 0 ? (
              <div className="space-y-10">
                <SpotlightGalleryPiece
                  product={spotlightProduct}
                  onQuickView={setQuickViewProduct}
                />

                {remainingProducts.length > 0 ? (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7 lg:pb-4">
                    {remainingProducts.map((product, index) => (
                      <motion.div
                        key={product.id}
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.14 }}
                        transition={{
                          duration: 0.54,
                          delay: (index % 3) * 0.065,
                          ease: CINEMA_EASE,
                        }}
                        className={index % 3 === 1 ? 'lg:translate-y-4' : ''}
                      >
                        <ProductCard
                          product={product}
                          priority={index < 3}
                          onQuickView={setQuickViewProduct}
                        />
                      </motion.div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <StatePanel
                variant="empty"
                title="No demonstration merchandise available yet"
                description="Visit the storefront page to explore seeded collectibles once the catalog is populated."
              />
            )}
          </div>
        </Container>
      </section>

      <ProductQuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
