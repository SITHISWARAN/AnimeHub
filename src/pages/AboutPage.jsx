import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { DEVELOPER, getDeveloperSocialLinks } from '../config/developer.js';
import { CINEMA_EASE } from '../utils/motion.js';
import { Container, Reveal, SectionHeader } from '../components/ui/index.js';

const PROJECT_FEATURES = [
  {
    index: '01.',
    title: 'Controlled Anime Discovery',
    detail:
      'Live search, genre, format, status, sorting, and pagination routed through an Express GraphQL service backed by AniList, preserving MyAnimeList-compatible routes with LRU caching and adaptive rate-limit pacing.',
  },
  {
    index: '02.',
    title: 'Community Reviews & Ratings',
    detail:
      'Authenticated members can write, edit, and remove 1–5 star reviews on AniList-verified anime titles, with server-computed ratings stored in MongoDB Atlas.',
  },
  {
    index: '03.',
    title: 'Curated Storefront & Guest Sync',
    detail:
      'Twelve INR-priced demonstration collectibles served with WebP artwork and JPEG fallbacks, quick-view previews, guest cart and wishlist persistence, and idempotent post-login merging.',
  },
  {
    index: '04.',
    title: 'Transactional Simulated Checkout',
    detail:
      'Multi-document MongoDB ACID transactions handle atomic stock checks, integer-paise totals, idempotency keys against duplicate orders, and private order history.',
  },
  {
    index: '05.',
    title: 'Protected Admin Workspace',
    detail:
      'Server-enforced role verification against MongoDB powers catalog updates, inventory control, safe product deactivation, and order status transitions with atomic stock restoration on cancellation.',
  },
];

const TECH_STACK = [
  {
    layer: 'Frontend',
    items: 'React 19 · Vite 8 · React Router 7 · Tailwind CSS v4 · Motion · Lenis · Lucide React',
  },
  {
    layer: 'Backend',
    items: 'Node.js (>=20) · Express.js (ESM) · cookie-parser · dotenv',
  },
  {
    layer: 'Database',
    items: 'MongoDB Atlas · Mongoose 9 (Multi-document ACID transactions)',
  },
  {
    layer: 'Security & Auth',
    items: 'HttpOnly JWT Cookies · bcryptjs · CSRF Origin & Sec-Fetch-Site Validation · Auth Rate Limiting',
  },
  {
    layer: 'Anime Metadata',
    items: 'AniList GraphQL API (Server-side proxy, SFW-filtered, idMal-mapped)',
  },
  {
    layer: 'Deployment Setup',
    items: 'Single-project Vite SPA + Express Serverless API configuration',
  },
];

const SKILL_AREAS = [
  {
    area: 'Interface Engineering',
    summary:
      'Building responsive React applications with deliberate typography, accessible keyboard and touch interactions, dual-theme systems, and compositor-friendly animations.',
  },
  {
    area: 'API & Backend Architecture',
    summary:
      'Designing structured Express services, input validation, resilient third-party API integration with caching and pacing, and predictable JSON error contracts.',
  },
  {
    area: 'Data Modeling & Integrity',
    summary:
      'Structuring MongoDB schemas, indexes, integer-unit financial calculations, idempotent mutations, and multi-document transactions that fail safely.',
  },
  {
    area: 'Web Application Security',
    summary:
      'Implementing HttpOnly cookie sessions, CSRF protections, password hashing, server-verified role checks, and safe client-to-server guest state merging.',
  },
];

export function AboutPage() {
  const socialLinks = getDeveloperSocialLinks();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'About AnimeHub — Sithiswaran';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    <div className="bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Animated Editorial Intro */}
      <section className="border-b border-[var(--border-hairline)]">
        <Container className="py-14 sm:py-20 lg:py-24">
          <div className="max-w-4xl">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: CINEMA_EASE }}
              className="font-mono text-xs font-medium tracking-[0.14em] text-[var(--text-muted)]"
            >
              About AnimeHub
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: CINEMA_EASE }}
              className="mt-4 font-display font-bold tracking-tight text-[var(--text-primary)] [text-wrap:balance]"
              style={{ fontSize: 'clamp(2.25rem, 5.4vw, 4.35rem)', lineHeight: 1.05 }}
            >
              Built with passion.{' '}
              <span className="text-[var(--accent)]">Powered by code.</span>
            </motion.h1>

            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, delay: 0.16, ease: CINEMA_EASE }}
              className="mt-7 h-px w-28 origin-left bg-[var(--accent)]"
            />

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2, ease: CINEMA_EASE }}
              className="mt-7 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg"
            >
              AnimeHub is a full-stack anime discovery journal and curated demonstration storefront
              crafted to pair expressive editorial presentation with practical, production-minded
              MERN engineering.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.28, ease: CINEMA_EASE }}
              className="mt-9 flex flex-wrap items-center gap-3.5"
            >
              <a
                href={DEVELOPER.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ah-btn-sheen inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors duration-150 hover:bg-[var(--accent-hover)] whitespace-nowrap"
              >
                <span>View Portfolio</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <Link
                to="/anime"
                className="inline-flex min-h-11 items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
              >
                <span>Explore Anime</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>

              <Link
                to="/store"
                className="inline-flex min-h-11 items-center px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] whitespace-nowrap"
              >
                Browse Store
              </Link>
            </motion.div>
          </div>
        </Container>
      </section>

      {/* Story & Purpose */}
      <section className="border-b border-[var(--border-hairline)]">
        <Container className="py-14 sm:py-18 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <Reveal className="lg:col-span-4">
              <p className="font-mono text-xs tracking-wide text-[var(--text-muted)]">
                Story &amp; Purpose
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl [text-wrap:balance]">
                Why AnimeHub was built
              </h2>
            </Reveal>

            <Reveal delayMs={80} className="space-y-5 text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-base lg:col-span-8">
              <p>
                AnimeHub began as a personal challenge to build a cohesive full-stack web platform
                around something genuinely enjoyable—anime culture—without settling for static mock
                screens or surface-level prototypes.
              </p>
              <p>
                Instead of separating visual design from backend engineering, the project brings
                both disciplines together in one codebase: a cinematic editorial interface backed by
                live AniList GraphQL discovery, server-side caching and rate-limit protection,
                MongoDB Atlas persistence, atomic checkout transactions, and role-based inventory
                administration.
              </p>
              <p>
                Every layer—from WebP asset delivery and responsive touch layouts to HttpOnly
                session cookies and guest-to-account cart and wishlist merging—was built to reflect
                real-world engineering tradeoffs and careful craftsmanship.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* Developer Profile */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <Container className="py-14 sm:py-18 lg:py-20">
          <SectionHeader
            eyebrow="Developer"
            title="Behind the project"
            description="Designed, architected, and developed end to end as a computer science portfolio project."
          />

          <div className="mt-10 grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Intentional Architectural Portrait Placeholder */}
            <Reveal className="lg:col-span-4">
              <figure className="max-w-[320px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                <div
                  role="img"
                  aria-label={`${DEVELOPER.name} developer photograph placeholder`}
                  className="relative flex aspect-[4/5] w-full flex-col justify-between overflow-hidden bg-[var(--bg-subtle)] p-6"
                >
                  <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
                    <span>Portrait</span>
                    <span>CSE · 2027</span>
                  </div>

                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <span
                      aria-hidden="true"
                      className="flex h-24 w-24 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] font-display text-4xl font-bold tracking-tight text-[var(--text-primary)]"
                    >
                      S
                    </span>
                    <span className="mt-4 font-mono text-[11px] text-[var(--text-muted)]">
                      Developer photograph placeholder
                    </span>
                  </div>

                  <div className="border-t border-[var(--border-hairline)] pt-3">
                    <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {DEVELOPER.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {DEVELOPER.role}
                    </p>
                  </div>
                </div>
              </figure>
            </Reveal>

            {/* Profile Details & Skills */}
            <Reveal delayMs={80} className="space-y-8 lg:col-span-8">
              <div className="space-y-2 border-b border-[var(--border-hairline)] pb-6">
                <h3 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  {DEVELOPER.name}
                </h3>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[var(--text-secondary)]">
                  <span>{DEVELOPER.role}</span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">
                    ·
                  </span>
                  <span>{DEVELOPER.education}</span>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-mono text-xs font-medium tracking-wide text-[var(--text-muted)]">
                  Full-Stack Development Focus
                </h4>
                <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
                  I focus on building complete web applications from database schema to user
                  interface—writing clean JavaScript across React and Node.js, structuring reliable
                  APIs, and paying close attention to responsiveness, accessibility, and
                  performance.
                </p>

                <div className="grid gap-6 pt-2 sm:grid-cols-2">
                  {SKILL_AREAS.map((skill) => (
                    <div
                      key={skill.area}
                      className="border-t border-[var(--border-hairline)] pt-4"
                    >
                      <h5 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        {skill.area}
                      </h5>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                        {skill.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Portfolio & Conditional Social Links */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={DEVELOPER.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ah-btn-sheen inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors duration-150 hover:bg-[var(--accent-hover)] whitespace-nowrap"
                >
                  <span>View Portfolio</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>

                {socialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* Project Features Overview */}
      <section className="border-b border-[var(--border-hairline)]">
        <Container className="py-14 sm:py-18 lg:py-20">
          <SectionHeader
            eyebrow="Capabilities"
            title="Core platform features"
            description="A concise overview of the working systems implemented across AnimeHub."
          />

          <ol className="mt-4 divide-y divide-[var(--border-hairline)]">
            {PROJECT_FEATURES.map((feature, idx) => (
              <li key={feature.index}>
                <Reveal
                  delayMs={Math.min(idx * 55, 220)}
                  className="grid gap-3 py-6 sm:grid-cols-12 sm:gap-6 sm:py-7"
                >
                  <div className="flex items-baseline gap-3 sm:col-span-5">
                    <span className="font-mono text-xs text-[var(--accent)] tabular-nums">
                      {feature.index}
                    </span>
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:col-span-7 sm:text-[15px]">
                    {feature.detail}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Technology Stack */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <Container className="py-14 sm:py-18 lg:py-20">
          <SectionHeader
            eyebrow="Architecture"
            title="Technology stack"
            description="The actual libraries, runtime, database, and services powering AnimeHub."
          />

          <dl className="mt-4 divide-y divide-[var(--border-hairline)]">
            {TECH_STACK.map((row, idx) => (
              <Reveal key={row.layer} delayMs={Math.min(idx * 45, 200)}>
                <div className="grid gap-2 py-5 sm:grid-cols-12 sm:gap-6">
                  <dt className="font-mono text-xs font-medium text-[var(--text-muted)] sm:col-span-4 sm:pt-0.5">
                    {row.layer}
                  </dt>
                  <dd className="text-sm leading-relaxed text-[var(--text-primary)] sm:col-span-8 sm:text-[15px]">
                    {row.items}
                  </dd>
                </div>
              </Reveal>
            ))}
          </dl>
        </Container>
      </section>

      {/* Educational Project Disclaimer */}
      <section>
        <Container className="py-14 sm:py-16">
          <Reveal>
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
              <p className="font-mono text-xs font-medium tracking-wide text-[var(--text-muted)]">
                Educational Project Disclaimer
              </p>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                AnimeHub is a non-commercial educational portfolio project built by {DEVELOPER.name}{' '}
                for software engineering demonstration and technical review. Storefront items are
                demonstration listings priced in INR, checkout runs strictly on simulated payments
                with fictional delivery details, real financial or banking information is never
                collected, and no anime video streaming is hosted or provided. Anime metadata is
                sourced from the AniList GraphQL API.
              </p>
            </div>
          </Reveal>
        </Container>
      </section>
    </div>
  );
}
