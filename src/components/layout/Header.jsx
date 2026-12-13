import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Menu, Moon, Search, ShoppingBag, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { CINEMA_EASE, SHARP_EASE } from '../../utils/motion.js';
import { CartPreviewDrawer } from '../store/CartPreviewDrawer.jsx';
import { Container } from '../ui/index.js';
import { GlobalSearchOverlay } from './GlobalSearchOverlay.jsx';

const PRIMARY_NAV_ITEMS = [
  { to: '/anime', label: 'Discover' },
  { to: '/store', label: 'Store' },
  { to: '/wishlist', label: 'Wishlist' },
  { to: '/orders', label: 'Orders' },
];

function BrandMark({ accent = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-6 w-6 shrink-0 max-[479px]:h-5 max-[479px]:w-5"
    >
      <path
        d="M3 6.5H21M5.5 10.5H18.5M8.5 6.5V19.5M15.5 6.5V19.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
      <rect
        x="10.5"
        y="2.75"
        width="3"
        height="3"
        fill={accent ? '#e11d2e' : 'var(--accent)'}
      />
    </svg>
  );
}

export function Header() {
  const { isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated, isAdmin, authLoading, logout } = useAuth();
  const { itemCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);

  const prevCartCountRef = useRef(itemCount);
  const isHome = pathname === '/';

  // Close overlays automatically when route changes
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setCartDrawerOpen(false);
  }

  // Trigger subtle cart indicator pulse when items are added
  useEffect(() => {
    if (itemCount > prevCartCountRef.current) {
      let active = true;
      let endTimer;
      Promise.resolve().then(() => {
        if (!active) {
          return;
        }
        setCartPulse(true);
        endTimer = window.setTimeout(() => setCartPulse(false), 560);
      });
      prevCartCountRef.current = itemCount;
      return () => {
        active = false;
        if (endTimer) {
          window.clearTimeout(endTimer);
        }
      };
    }
    prevCartCountRef.current = itemCount;
    return undefined;
  }, [itemCount]);

  useEffect(() => {
    if (!isHome) {
      return undefined;
    }

    const handleScroll = () => {
      setScrolled(window.scrollY > 36);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isHome]);

  // Global Ctrl+K / Cmd+K shortcut for search overlay & Escape for mobile menu
  useEffect(() => {
    const handleGlobalKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCartDrawerOpen(false);
        setMobileMenuOpen(false);
        setSearchOpen((prev) => !prev);
        return;
      }

      if (event.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [mobileMenuOpen]);

  const transparentOverHero = isHome && !scrolled && !mobileMenuOpen;

  const navItems = isAdmin
    ? [...PRIMARY_NAV_ITEMS, { to: '/admin', label: 'Admin' }]
    : PRIMARY_NAV_ITEMS;

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      setMobileMenuOpen(false);
      navigate('/');
    } finally {
      setSigningOut(false);
    }
  };

  const displayName = user?.name ? user.name.split(' ')[0] : '';

  const headerPositionClass = isHome ? 'fixed inset-x-0 top-0 z-40' : 'sticky top-0 z-40';
  const headerSurfaceClass = transparentOverHero
    ? 'border-b border-white/12 bg-gradient-to-b from-[#06070b]/90 via-[#06070b]/50 to-transparent text-white'
    : 'border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/94 backdrop-blur-xl text-[var(--text-primary)]';

  const iconButtonClass = transparentOverHero
    ? 'text-white/90 hover:bg-white/12 hover:text-white'
    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]';

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: CINEMA_EASE }}
        className={`${headerPositionClass} ${headerSurfaceClass} transition-[background-color,border-color,color] duration-300`}
      >
        <Container className="max-[479px]:px-1.5">
          <div className="flex h-16 items-center justify-between gap-2 sm:gap-4 md:h-[76px] md:gap-8 max-[479px]:gap-0">
            {/* Prominent AnimeHub Wordmark */}
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`group inline-flex items-center gap-0.5 min-[480px]:gap-1 sm:gap-3 font-display text-[13px] font-extrabold tracking-tight whitespace-nowrap shrink-0 transition-colors duration-200 min-[480px]:text-base sm:text-2xl ${
                transparentOverHero ? 'text-white' : 'text-[var(--text-primary)]'
              }`}
            >
              <BrandMark accent={transparentOverHero} />
              <span>AnimeHub</span>
            </Link>

            {/* Primary Navigation with Sliding Active Indicator */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-6 lg:gap-10"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `relative py-1.5 text-[15px] font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors duration-200 ${
                      transparentOverHero
                        ? isActive
                          ? 'text-white'
                          : 'text-white/80 hover:text-white'
                        : isActive
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{item.label}</span>
                      {isActive ? (
                        <motion.span
                          layoutId="animehub-nav-underline"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-x-0 -bottom-1 h-[3px] bg-[#e11d2e]"
                        />
                      ) : null}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            {/* Action Cluster: Global Search (Ctrl+K), Theme, Wishlist, Cart Drawer & Auth */}
            <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0 max-[479px]:gap-0">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  setMobileMenuOpen(false);
                  setSearchOpen(true);
                }}
                aria-expanded={searchOpen}
                aria-label="Search anime and merchandise (Ctrl+K)"
                title="Search anime & store (Ctrl+K)"
                className={`inline-flex h-11 min-w-10 items-center justify-center gap-2 px-2 sm:px-2.5 max-[479px]:w-8 max-[479px]:min-w-8 max-[479px]:px-0 transition-colors duration-150 cursor-pointer ${iconButtonClass}`}
              >
                <Search className="h-[18px] w-[18px]" aria-hidden="true" />
                <kbd
                  className={`hidden xl:inline-flex items-center border px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                    transparentOverHero
                      ? 'border-white/25 text-white/75'
                      : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                  }`}
                >
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className={`hidden lg:inline-flex h-11 w-11 items-center justify-center transition-colors duration-150 cursor-pointer ${iconButtonClass}`}
              >
                {isDark ? (
                  <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>

              <Link
                to="/wishlist"
                aria-label={
                  wishlistCount > 0 ? `Saved wishlist (${wishlistCount} items)` : 'Saved wishlist'
                }
                className={`inline-flex h-11 min-w-10 items-center justify-center gap-1 px-2 sm:min-w-11 sm:gap-1.5 sm:px-2.5 max-[479px]:w-8 max-[479px]:min-w-8 max-[479px]:gap-0 max-[479px]:px-0 transition-colors duration-150 ${iconButtonClass}`}
              >
                <Heart
                  className={`h-[18px] w-[18px] ${wishlistCount > 0 ? 'text-[#e11d2e] fill-[#e11d2e]' : ''}`}
                  aria-hidden="true"
                />
                {wishlistCount > 0 ? (
                  <motion.span
                    key={`wish-${wishlistCount}`}
                    initial={{ scale: 1.38 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                    className={`font-mono text-xs font-bold tabular-nums ${
                      transparentOverHero ? 'text-white' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {wishlistCount}
                  </motion.span>
                ) : null}
              </Link>

              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setMobileMenuOpen(false);
                  setCartDrawerOpen(true);
                }}
                aria-expanded={cartDrawerOpen}
                aria-label={
                  itemCount > 0 ? `Open shopping cart preview (${itemCount} items)` : 'Open shopping cart preview'
                }
                className={`relative inline-flex h-11 min-w-10 items-center justify-center gap-1 px-2 sm:min-w-11 sm:gap-1.5 sm:px-2.5 max-[479px]:w-8 max-[479px]:min-w-8 max-[479px]:gap-0 max-[479px]:px-0 transition-colors duration-150 cursor-pointer ${iconButtonClass}`}
              >
                <motion.span
                  animate={cartPulse ? { scale: [1, 1.24, 1] } : { scale: 1 }}
                  transition={{ duration: 0.34, ease: SHARP_EASE }}
                  className="inline-flex items-center"
                >
                  <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
                </motion.span>
                {itemCount > 0 ? (
                  <motion.span
                    key={`cart-${itemCount}`}
                    initial={{ scale: 1.5, y: -2 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 20 }}
                    className={`font-mono text-xs font-bold tabular-nums ${
                      transparentOverHero ? 'text-[#ff6b79]' : 'text-[var(--accent)]'
                    }`}
                  >
                    {itemCount}
                  </motion.span>
                ) : null}
              </button>

              {!authLoading && isAuthenticated ? (
                <div
                  className={`hidden lg:flex items-center gap-3 pl-3 ml-1 border-l ${
                    transparentOverHero ? 'border-white/25' : 'border-[var(--border-hairline)]'
                  }`}
                >
                  <span
                    className={`max-w-[120px] truncate text-sm font-semibold ${
                      transparentOverHero ? 'text-white' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {displayName}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={signingOut}
                    className={`inline-flex min-h-10 items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer disabled:opacity-50 ${
                      transparentOverHero
                        ? 'border-white/35 text-white hover:border-[#e11d2e] hover:bg-white/10'
                        : 'border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="ah-btn-sheen hidden lg:inline-flex min-h-10 items-center justify-center bg-[#e11d2e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#f42f40] whitespace-nowrap shrink-0 transition-colors duration-150 ml-1"
                >
                  Sign in
                </Link>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className={`inline-flex h-11 w-11 items-center justify-center max-[479px]:w-8 lg:hidden transition-colors duration-150 cursor-pointer ${iconButtonClass}`}
              >
                {isDark ? (
                  <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((open) => !open)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className={`inline-flex h-11 w-11 items-center justify-center max-[479px]:w-8 lg:hidden cursor-pointer ${
                  transparentOverHero
                    ? 'text-white hover:bg-white/10'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </Container>

        {/* Motion-animated mobile navigation drawer */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <motion.div
              key="mobile-nav-drawer"
              id="mobile-navigation"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.26, ease: SHARP_EASE }}
              className="overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] lg:hidden"
            >
              <nav aria-label="Mobile navigation">
                <Container className="py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                  <div className="mb-4">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setSearchOpen(true);
                      }}
                      className="flex min-h-11 w-full items-center gap-2.5 border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Search className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <span className="truncate">Search anime or store…</span>
                    </button>
                  </div>

                  <div className="flex flex-col divide-y divide-[var(--border-hairline)]">
                    {[...navItems, { to: '/cart', label: 'Cart' }].map((item, idx) => (
                      <motion.div
                        key={item.to}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.03, ease: CINEMA_EASE }}
                      >
                        <NavLink
                          to={item.to}
                          onClick={() => setMobileMenuOpen(false)}
                          className={({ isActive }) =>
                            `flex min-h-11 items-center justify-between py-3 font-display text-base font-semibold transition-colors ${
                              isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                            }`
                          }
                        >
                          <span>{item.label}</span>
                          {item.to === '/wishlist' && wishlistCount > 0 ? (
                            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                              {wishlistCount} saved
                            </span>
                          ) : item.to === '/cart' && itemCount > 0 ? (
                            <span className="font-mono text-xs text-[var(--accent)] tabular-nums">
                              {itemCount} in bag
                            </span>
                          ) : null}
                        </NavLink>
                      </motion.div>
                    ))}

                    {!authLoading && isAuthenticated ? (
                      <div className="flex items-center justify-between gap-3 pt-4">
                        <span className="truncate text-xs text-[var(--text-secondary)]">
                          Signed in as <strong className="text-[var(--text-primary)]">{user?.name}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={handleLogout}
                          disabled={signingOut}
                          className="inline-flex min-h-11 items-center gap-1.5 border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--accent)] cursor-pointer disabled:opacity-50"
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          Sign out
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 pt-4">
                        <NavLink
                          to="/login"
                          onClick={() => setMobileMenuOpen(false)}
                          className="inline-flex min-h-11 flex-1 items-center justify-center bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)]"
                        >
                          Sign in
                        </NavLink>
                        <NavLink
                          to="/register"
                          onClick={() => setMobileMenuOpen(false)}
                          className="inline-flex min-h-11 flex-1 items-center justify-center border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--text-primary)]"
                        >
                          Register
                        </NavLink>
                      </div>
                    )}
                  </div>
                </Container>
              </nav>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.header>

      <GlobalSearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <CartPreviewDrawer isOpen={cartDrawerOpen} onClose={() => setCartDrawerOpen(false)} />
    </>
  );
}
