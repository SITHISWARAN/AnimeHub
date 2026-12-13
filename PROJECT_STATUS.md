# AnimeHub — Project Status

## Current Phase

- **Completed:**
  - Phase 1 — Foundation, JavaScript Migration & Design System (approved)
  - Phase 2 — Controlled Express Jikan API v4 Service & Anime Discovery (approved)
  - Phase 3 — MongoDB Models, Seeding & Authentication (approved)
  - Phase 4 & 4.1 — Storefront, Cart, Wishlist, Anime Reviews & Integration Stabilization (conditionally approved)
  - Phase 5 — Simulated Checkout, Order History & Protected Admin Dashboard (approved)
  - Phase 6 — Deployment Preparation, Final QA & Portfolio Polish (approved at implementation level)
  - Post-Phase 6 — Cinematic Frontend Redesign, Iconic Anime Hero, Transitions & Color/Lighting Refinement (completed)
  - Post-Phase 6 — AniList GraphQL API Migration (completed & verified live against AniList + MongoDB Atlas)
  - Post-Phase 6 — Premium Interactive Experience & Visual Polish (completed)
  - **Final Reliability, Performance & Responsive Optimization (completed & verified; awaiting final approval before GitHub push / Vercel deployment)**
- **Next Action:** Review the final optimization report and test interactively on mobile and desktop browsers. Do not deploy or push to GitHub until explicitly approved.

## Approved Architectural Decisions & Final Hardening

1. **Stack:** Pure JavaScript (`.js`/`.jsx`), React 19 + Vite 8, Tailwind CSS v4, React Router 7, Lucide React, Motion for React (`motion/react`), Lenis (`lenis`), Node.js (>=20) + Express.js (ESM), MongoDB Atlas + Mongoose 9, `bcryptjs`, `jsonwebtoken`, AniList GraphQL API (`https://graphql.anilist.co`). Zero TypeScript, zero GSAP, zero Jikan fallback, zero AI/Gemini dependencies, and zero Redis/external cache dependencies.
2. **Authentication & Security:**
   - `HttpOnly` JWT cookies (`animehub_session`) with `Secure` enabled in production and `SameSite=Lax` by default for same-origin deployment.
   - Strict server-side CSRF origin (`Origin`/`Referer`) and `Sec-Fetch-Site` enforcement (`server/middleware/security.js`), auth rate limiting (`server/middleware/rateLimit.js`), and server-enforced `requireAuth` + `requireAdmin` backed by live MongoDB user lookup. Public registration always assigns `role: "user"`.
   - Public `/api/health` endpoint hardened (`Cache-Control: no-store`; removed internal `environment`, `productCount`, and raw driver error class names).
3. **Explicit Seeding & Static Assets:**
   - Automatic database writes on startup remain disabled (`server.js` and `"dev": "node server.js"`). All 12 demonstration products across 5 categories are live in MongoDB Atlas (`npm run seed` remains explicit and idempotent).
   - Removed legacy duplicate `/src/assets/images/` directory and redundant Vite copy hook; all 12 catalog images live cleanly in `/public/images/merch/*.jpg` and build to `/dist/images/merch/*.jpg`.
4. **Atomic Checkout Consistency, Idempotency & Concurrent Cart Safety (Phase 6 Hardening):**
   - Removed the standalone MongoDB compensating rollback fallback from `server/controllers/orderController.js`. Both simulated checkout and admin order cancellation now fail safely with `503 TRANSACTIONS_UNAVAILABLE` if MongoDB transactions are unsupported, preserving stock and cart integrity.
   - Every checkout request requires an `idempotencyKey` backed by unique compound index `{ user: 1, idempotencyKey: 1 }`. `CheckoutPage.jsx` keeps the key stable across retries/double-clicks of the same purchase attempt (with a synchronous submission ref guard) and resets it after order completion so users can intentionally place a second order containing identical products.
   - `CheckoutPage.jsx` submits the confirmed `expectedItems` snapshot; inside the ACID transaction, `orderController.js` validates every confirmed item is present in the user's cart (`409 CART_CHANGED` if removed/reduced), charges only the confirmed items, and deducts only the purchased quantities from `Cart`—ensuring unrelated items concurrently added in another tab are neither unexpectedly charged nor silently wiped.
   - Real payment credential fields (`cardNumber`, `cvv`, `upiId`, etc.) remain explicitly rejected (`400 REAL_PAYMENT_DISALLOWED`).
5. **Accessibility, Performance & Dead-Code Cleanup:**
   - Defined the missing `--danger` CSS custom property in both light (`#b91c1c`) and dark (`#f87171`) themes in `src/index.css` so validation errors, stock warnings, and destructive highlights render with high contrast.
   - Removed `focus:outline-none` from form controls across `CheckoutPage.jsx`, `AdminPage.jsx`, `StorePage.jsx`, and `AnimeReviewsSection.jsx` so global `:focus-visible` keyboard focus rings remain clearly visible.
   - Added route-level `React.lazy` + `Suspense` code splitting in `src/App.jsx` (reducing initial JS bundle from `715.48 kB` / `189.50 kB gzip` to `545.11 kB` / `160.88 kB gzip`), added scroll-to-top on route navigation in `AppShell.jsx`, and removed dead `src/components/layout/PhaseScopePage.jsx`.
6. **Vercel Deployment Configuration:**
   - Hardened `vercel.json` with explicit `"buildCommand": "npm run build"`, `"outputDirectory": "dist"`, `/api` + `/api/(.*)` routing to `/api/index.js`, and SPA rewrites excluding `/api`, `/assets/`, and `/images/` so API failures and missing static assets never turn into `200 index.html`.
   - Tuned Jikan upstream timeouts (`4000ms` primary with max 1 retry + `350ms` backoff; `2500ms` with 0 retries for secondary detail recommendations) so worst-case latency remains within Vercel Hobby's 10-second serverless limit.
   - Declared `"engines": { "node": ">=20.0.0" }` in `package.json` and refreshed `.env.example` and `README.md`.
7. **Cinematic Landing Page & Iconic Anime Hero (Post-Phase 6 Refinements):**
   - Built a 6-scene full-viewport cinematic hero (`CinematicHero.jsx`) showcasing original tribute WebP artwork for Dragon Ball Z (`813`), Demon Slayer (`38000`), One Piece (`21`), Attack on Titan (`16498`), Jujutsu Kaisen (`40748`), and Naruto: Shippuden (`1735`) stored locally in `/public/images/hero/` (100% independent of Jikan availability) with verified `/anime/:malId` detail links.
   - Implemented `750ms` optical background crossfades with subtle camera zoom/depth drift, soft feathered character mask reveals (`.ah-char-mask-reveal`), staggered blur-to-sharp display headlines preserving the `.ah-crimson-shimmer` lighting effect, and `720ms` crossfading per-scene atmospheric canvas particles (`AtmosphericCanvas.jsx`).
   - Added 4-second seamless infinite autoplay with adjacent-scene preloading, offscreen/tab-hidden/reduced-motion pausing, compact bottom-right translucent Prev/Pause/Next controls with a synchronized 6-segment progress bar, keyboard arrow navigation, mobile swipe gestures, and rapid-click transition locking.
   - Applied unique per-scene color grading, `mix-blend-soft-light` color harmony, `mix-blend-screen` volumetric sky lighting, backlit character auras, scene-matched rim lighting, and localized text-only readability scrims; cleaned up unused legacy editorial images so `public/images/` contains only active assets.
8. **AniList GraphQL API Migration (Sole Anime Provider):**
   - Replaced `server/services/jikanService.js` with `server/services/anilistService.js` querying `https://graphql.anilist.co` (`ANILIST_API_URL` in `server/config/env.js` and `.env.example`).
   - Preserved MyAnimeList identities via `idMal` (`idMal_not: null`), keeping `/anime/:malId` routes, all 6 hero links, all 12 seeded merchandise associations, and existing MongoDB `AnimeReview.malId` records untouched with zero database migration.
   - Mapped all 17 SFW AniList genres deterministically to MAL numeric IDs (rejecting unsupported genre IDs explicitly with `400 UNSUPPORTED_GENRE`), normalized `averageScore` (`0–100` → `0–10`), extracted real all-time `RATED` / `POPULAR` ranks, stripped HTML tags from descriptions into plain text, and surfaced real `bannerUrl` + `source` metadata on `AnimeDetailPage.jsx`.
   - Protected against AniList's live `30 req/min` throttle via single-query GraphQL batching (homepage `airing`+`popular` in 1 call; detail+relations+recommendations in 1 call), bounded in-memory LRU caching (`140` entries), in-flight coalescing, adaptive pacing from `X-RateLimit-Remaining`, `4500ms` timeouts, max 1 retry with `Retry-After`, and HTTP-200 GraphQL error handling. Note: in-memory caching/pacing is process-local per serverless instance on Vercel.
9. **Final Reliability, Performance & Responsive Optimization:**
   - **Cookie Policy & Session Verification:** Preserved `HttpOnly; SameSite=Lax` for local HTTP dev (`secure: false`) and standard production HTTPS (`secure: true`). Added explicit server-owned preview-only cookie mode (`EMBEDDED_PREVIEW_COOKIES=true` or non-production AI Studio `APP_URL`) emitting `SameSite=None; Secure; Partitioned; HttpOnly` without trusting forwarded headers. `AuthContext.jsx` verifies session persistence via `/api/auth/me` immediately after login/register and displays an actionable notice if a browser blocks third-party cookies in an iframe.
   - **Guest Wishlist & Safe Post-Login Merge:** Implemented `localStorage` guest wishlist (`animehub-guest-wishlist`) hydrated via `POST /api/products/lookup`, optimistic toggle/remove with clean rollback, atomic idempotent `POST /api/wishlist/merge` (`$addToSet` with active-product filtering), safe guest storage clearing only after confirmed server sync, and immediate in-memory state isolation on sign-out/account switches (`prevUserIdRef`).
   - **Measured Asset & Bundle Performance:** Generated optimized `.webp` variants for all 12 merchandise images (`8,558,728 B` / `8.16 MB` → `671,044 B` / `655.3 KB`, **92.2% reduction**) served via `<picture>` with `.jpg` fallbacks preserved; preloaded only Scene 1 hero WebP assets with `fetchpriority="high"` and `img.decode()` readiness for subsequent scenes; shortened `IntroCurtain` to ~450ms; replaced redundant `setTimeout(..., 0)` fetch delays with immediate microtasks; added Vite 8 Rolldown vendor splitting (`index.js` reduced from `834.12 kB` monolithic bundle with `>500 kB` warning to `220.93 kB` / `47.70 kB gzip` app entry + cacheable `vendor-react`, `vendor-motion`, `vendor-icons` chunks).
   - **Responsive Audit (320px–1920px) & GPU Interactions:** Added mobile header wishlist badge + safe-area insets (`viewport-fit=cover`), mobile bottom-sheet `ProductQuickViewModal`, full-height mobile `GlobalSearchOverlay`, GPU top scroll progress bar, spring heart-pop & `AnimatePresence` cart/wishlist removal transitions, and refactored pointermove tilt/lighting in `AnimeCard`, `ProductCard`, and `BoutiqueShowcaseSection` from React `useState` to direct DOM refs (zero React re-renders during pointer moves).

## Admin Account Promotion Procedure (MongoDB Atlas)

AnimeHub never hardcodes admin credentials and never allows public registration to assign `role: "admin"`. To promote a designated account:
1. Register normally through `/register`.
2. Open MongoDB Atlas → **Browse Collections** → `animehub.users`.
3. Locate your user document by `email`, edit `"role": "user"` to `"role": "admin"`, and save.
4. Refresh `/admin` — `requireAdmin` verifies the role directly from MongoDB.

## Verification Log (Explicit Distinction by Evidence Type)

### Live MongoDB Atlas Integration Checks (Phase 6 — Isolated Records, Cleaned Up After Run)
- **Database State:** Verified `initialProductCount = 12` and `finalProductCount = 12` after removing only verification-created users, carts, orders, and isolated test products.
- **Health & Routing:** Verified `GET /api/health?db=true` returned `200`, `Cache-Control: no-store`, `database.reachable: true`, and zero leaked `environment`/`productCount` fields; verified unknown `/api/nonexistent-phase6-route` returned JSON `404`.
- **Auth & CSRF Regression:** Verified public registration forced `role: "user"`, standard user received `403` on `/api/admin/summary`, and cross-origin `POST /api/orders` received `403`.
- **Intentional Repeat Identical Order & Idempotency:** Verified Order #1 (`201`, stock `5 → 4`), duplicate replay with same key (`200`, `idempotentReplay: true`, same `orderNumber`), and intentional Order #2 for the exact same product with a fresh key (`201`, distinct `orderNumber`, stock `4 → 3`).
- **Concurrent Cart Modification Protection:** Verified submitting checkout for Item A while Item B was also present in the cart ordered **only** Item A (`totalPaise: 150000`), left Item B stock untouched (`5`), and preserved Item B in both the returned cart and MongoDB `Cart`; verified submitting a stale checkout snapshot after an item was removed from the cart failed cleanly with `409 CART_CHANGED` while preserving current cart and stock.
- **Order History Regression:** Verified all 3 test orders persisted and returned in `GET /api/orders`.

### Unit & Mocked Verification Checks (Phase 6)
- **Transaction-Unavailable Fail-Safe:** Verified stubbing `mongoose.startSession()` to throw MongoDB standalone error code `20` returned `503 TRANSACTIONS_UNAVAILABLE` with zero compensating writes, leaving product stock (`5`) and cart (`1` item) completely untouched.
- **Vercel Entry & Static Assets:** Verified `api/index.js` exports a callable Express handler without binding a listening port, `vercel.json` parses cleanly, all 12 seeded product image URLs exist in both `public/images/merch/` and `dist/images/merch/`, and `dist/src/` no longer exists.

### Static Inspection, Lint & Production Build Checks (Phase 6)
- **ESLint (`npm run lint`):** Passed (0 errors).
- **Production Build (`npm run build`):** Passed cleanly with route-level code splitting (`index.js` reduced to `545.11 kB` / `160.88 kB gzip`, CSS `32.27 kB` / `6.69 kB gzip`).
- **CSS & Accessibility Audit:** Static scan verified all 15 `var(--*)` custom properties used across `src/` are defined in both light and dark themes, zero `focus:outline-none` remains on inputs, and zero obsolete phase notices remain in user-facing UI.

### Live AniList GraphQL + MongoDB Atlas Verification (Post-Phase 6 Migration)
- **Live AniList Endpoints:** Verified `GET /api/anime/home` (`200`, 4 featured / 8 airing / 8 popular, second request `cached: true`), `GET /api/anime/genres` (`200`, 17 SFW genres), `GET /api/anime` (`200`, 18 titles with posters/ratings/pagination), `GET /api/anime?q=naruto` (`200`, Naruto / Shippuden / Boruto), `GET /api/anime?genres=1,10&order_by=score&sort=desc` (`200`), `GET /api/anime?type=tv&status=airing&page=2` (`200`, page 2 TV airing), `GET /api/anime?genres=999` (`400 UNSUPPORTED_GENRE`), `GET /api/anime/38000` (`200`, Demon Slayer with banner, 5 relations, 8 recommendations), and `GET /api/anime/99999999` (`404 ANIME_NOT_FOUND`).
- **Hero & Merchandise ID Continuity:** Verified all 6 hero `malId`s (`813, 38000, 21, 16498, 40748, 1735`) and all 10 unique seeded merchandise `malId`s (`1, 19, 30, 205, 457, 5114, 38000, 40748, 44511, 52991`) resolved `200` via `/api/anime/:malId`.
- **Authenticated Review CRUD & Security Regression:** Verified `POST /api/auth/register` (`201`, `role: "user"`), CSRF rejection (`403`), admin guard (`403`), AniList-verified review creation (`201` on `38000`), listing (`200`), edit (`200`), and deletion (`200`). *(The created review was deleted via API; because `MONGODB_URI` is scoped to the dev server process and not exposed to subshells, the single synthetic test account `anilist_verify_*@example.com` remains isolated in `users` with zero reviews/orders.)*
- **Unit Edge-Case Checks:** Verified HTTP `200` GraphQL errors (`502 UPSTREAM_GRAPHQL_ERROR`), `429` with `Retry-After` (`retryAfterSeconds`), and accurate `totalItems` adjustment when items without `idMal` are excluded.
- **Lint & Build:** `npm run lint` (`0` errors) and `npm run build` succeeded cleanly.

### Live Final Reliability, Performance & E2E Verification
- **Cookie Policy Matrix (Unit Verified):** Verified all 5 server-owned configurations — `local-http-dev` (`SameSite=Lax; HttpOnly`), `standard-prod-https` (`SameSite=Lax; Secure; HttpOnly`), `explicit-preview-flag` (`SameSite=None; Secure; Partitioned; HttpOnly`), `ai-studio-app-url-dev` (`SameSite=None; Secure; Partitioned; HttpOnly`), and `prod-keeps-lax-by-default` (`SameSite=Lax; Secure; HttpOnly`).
- **Live HTTP E2E Suite (`http://localhost:3000`):** Verified `GET /api/health` (`connected`), all `12` `.webp` + `12` `.jpg` merch assets (`200`), live AniList home/search/genre/detail (`200`), `POST /api/products/lookup` filtering invalid/missing IDs (`4` requested → `2` active returned), cross-origin CSRF rejection (`403`), auth register (`201`) / `/me` (`authenticated: true`) / logout (`200`, expired cookie) / re-login (`200`), `POST /api/wishlist/merge` filtering duplicates/invalid/missing IDs and staying idempotent on repeat calls (`2` → `2`), `POST /api/wishlist/:id/move-to-cart`, `POST /api/cart/merge` (`totalPaise: 899800` authoritative INR match), admin RBAC rejection for standard users (`403`), and Demon Slayer (`38000`) review CRUD (`POST 201` with 1–5 rating validation, `PATCH 200`, `DELETE 200`).
- **Production Build & Lint:** `npm run lint` (`0` errors, `0` warnings) and `npm run build` (`2.21s`, zero `>500 kB` warnings; `index.js` `220.93 kB` / `47.70 kB gzip`, `vendor-react` `469.88 kB`, `vendor-motion` `195.23 kB`, `vendor-icons` `8.44 kB`).

### Mandatory Remaining Manual & Live Release Checks (Pending Outside Sandbox)
1. **Manual Browser Visual & Interactive QA:** Headless browser tools (`chromium`/`playwright`) are unavailable in this container. Visually verify the live preview for Homepage (hero + live airing/popular feeds), Discover (`/anime` titles, posters, ratings, filters, pagination), Anime Detail (`/anime/38000` banner, metadata, relations, recommendations, reviews), dark/light contrast, keyboard navigation, and e-commerce/admin flows.
2. **Live Vercel Deployment Verification:** Single-project Vercel build, production `Secure` cookie behavior over HTTPS, serverless MongoDB Atlas connectivity, AniList outbound requests, and `/api/*` + SPA rewrite behavior must be verified upon live deployment.
