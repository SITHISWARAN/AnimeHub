import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { DEVELOPER, getDeveloperSocialLinks } from '../../config/developer.js';
import { CINEMA_EASE } from '../../utils/motion.js';
import { useSmoothScroll } from '../motion/SmoothScrollProvider.jsx';
import { Container } from '../ui/index.js';

function FooterBrandMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6 shrink-0">
      <path
        d="M3 6.5H21M5.5 10.5H18.5M8.5 6.5V19.5M15.5 6.5V19.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
      <rect x="10.5" y="2.75" width="3" height="3" fill="var(--accent)" />
    </svg>
  );
}

export function Footer() {
  const { scrollTo } = useSmoothScroll();
  const socialLinks = getDeveloperSocialLinks();

  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {/* Subtle crimson architectural hairline reveal */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.75, ease: CINEMA_EASE }}
        className="h-[2px] w-full origin-left bg-gradient-to-r from-[var(--accent)] via-[var(--accent)]/40 to-transparent"
      />

      <Container className="py-12 sm:py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: CINEMA_EASE }}
            className="space-y-3.5 md:col-span-4"
          >
            <Link
              to="/"
              className="group inline-flex items-center gap-3 font-display text-xl font-extrabold tracking-tight text-[var(--text-primary)] transition-colors hover:text-[var(--accent)]"
            >
              <span className="transition-transform duration-300 group-hover:-translate-y-0.5">
                <FooterBrandMark />
              </span>
              <span>AnimeHub</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              An anime discovery journal and curated demonstration merchandise storefront built
              with React, Express, MongoDB, and the AniList GraphQL API.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, delay: 0.06, ease: CINEMA_EASE }}
            className="space-y-3 md:col-span-2"
          >
            <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-[var(--text-muted)]">
              Platform
            </h2>
            <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <Link to="/anime" className="hover:text-[var(--accent)] transition-colors">
                  Discover Anime
                </Link>
              </li>
              <li>
                <Link to="/store" className="hover:text-[var(--accent)] transition-colors">
                  Merchandise Store
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-[var(--accent)] transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-[var(--accent)] transition-colors">
                  Order History
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[var(--accent)] transition-colors">
                  Admin Workspace
                </Link>
              </li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, delay: 0.1, ease: CINEMA_EASE }}
            className="space-y-3 md:col-span-2"
          >
            <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-[var(--text-muted)]">
              Project
            </h2>
            <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <Link to="/about" className="hover:text-[var(--accent)] transition-colors">
                  About AnimeHub
                </Link>
              </li>
              <li>
                <a
                  href={DEVELOPER.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[var(--accent)] transition-colors"
                >
                  <span>Developer Portfolio</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
              {socialLinks.map((social) => (
                <li key={social.id}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--accent)] transition-colors"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, delay: 0.14, ease: CINEMA_EASE }}
            className="space-y-3 md:col-span-4"
          >
            <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-[var(--text-muted)]">
              Demonstration Notice
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Educational portfolio demonstration platform. All storefront prices are displayed in
              INR, checkout uses simulated payments with fictional delivery details, and no real
              financial data is collected.
            </p>
          </motion.div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-1">
            <p className="font-medium text-[var(--text-secondary)]">
              Designed &amp; developed by{' '}
              <a
                href={DEVELOPER.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-primary)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:underline"
              >
                {DEVELOPER.name}
              </a>
            </p>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <p>Anime metadata sourced via AniList GraphQL API · No video streaming</p>
          </div>

          <button
            type="button"
            onClick={() => scrollTo(0)}
            className="inline-flex min-h-9 items-center gap-1.5 self-start font-mono text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)] sm:self-auto cursor-pointer whitespace-nowrap"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </Container>
    </footer>
  );
}
