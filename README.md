<h1 align="center">AnimeHub</h1>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=22&duration=3000&pause=1200&color=F4511E&center=true&vCenter=true&width=560&lines=Discover+anime.+Review+it.+Shop+it.;Full-stack+MERN%2C+built+end+to+end." alt="Discover anime. Review it. Shop it. Full-stack MERN, built end to end." />
</p>

<p align="center">
  <a href="#implemented-features"><b>Features</b></a> &nbsp; / &nbsp;
  <a href="#architecture--directory-structure"><b>Architecture</b></a> &nbsp; / &nbsp;
  <a href="#local-development-setup"><b>Run it locally</b></a> &nbsp; / &nbsp;
  <a href="#known-limitations--current-verification-status"><b>Limitations</b></a>
</p>

<img src="https://github.com/user-attachments/assets/9454b867-ec33-4b8e-9a94-c079ef2f8cb2" alt="AnimeHub storefront banner" width="100%">

<!-- Screenshots are stored in the top-level Screenshots folder beside this README. -->
<details open>
<summary><strong>Screenshot gallery</strong> &nbsp; · &nbsp; Home → Discovery → Anime → Store</summary>

<table>
  <tr>
    <td width="50%"><a href="Screenshots/Landing%20page.png"><img width="100%" src="Screenshots/Landing%20page.png" alt="AnimeHub landing page"></a></td>
    <td width="50%"><a href="Screenshots/Landing%20page%202.png"><img width="100%" src="Screenshots/Landing%20page%202.png" alt="AnimeHub featured anime carousel"></a></td>
  </tr>
  <tr>
    <td width="50%"><a href="Screenshots/Landing%20page%203.png"><img width="100%" src="Screenshots/Landing%20page%203.png" alt="Dragon Ball Z landing showcase"></a></td>
    <td width="50%"><a href="Screenshots/Discovery.png"><img width="100%" src="Screenshots/Discovery.png" alt="Anime discovery page"></a></td>
  </tr>
  <tr>
    <td width="50%"><a href="Screenshots/animes.png"><img width="100%" src="Screenshots/animes.png" alt="Anime catalogue"></a></td>
    <td width="50%"><a href="Screenshots/popular.png"><img width="100%" src="Screenshots/popular.png" alt="Popular anime showcase"></a></td>
  </tr>
  <tr>
    <td width="50%"><a href="Screenshots/Store.png"><img width="100%" src="Screenshots/Store.png" alt="AnimeHub storefront"></a></td>
    <td width="50%"><a href="Screenshots/Animations.png"><img width="100%" src="Screenshots/Animations.png" alt="AnimeHub animations showcase"></a></td>
  </tr>
</table>

</details>

AnimeHub is a full-stack MERN portfolio platform combining **anime discovery** (via the AniList GraphQL API), **community anime reviews & ratings**, and a **curated demonstration merchandise storefront** priced in Indian Rupees (INR).

<p align="center">
  <code>React 19</code> &nbsp; <code>Vite 8</code> &nbsp; <code>Express</code> &nbsp; <code>MongoDB Atlas</code> &nbsp; <code>Tailwind v4</code>
</p>

> [!NOTE]
> **Portfolio Demonstration Notice:** AnimeHub is built strictly for software engineering portfolio and technical review. Checkout uses simulated payments with prefilled fictional delivery details—real card numbers, UPI IDs, and banking credentials are never requested and are explicitly rejected by the server. No anime video streaming is provided.

## Implemented Features

<details open>
<summary><code>01</code> &nbsp; <strong>Editorial Dual-Theme UI</strong></summary>

Warm alabaster light mode and deep ink dark mode (`Syne`, `Plus Jakarta Sans`, `JetBrains Mono`) with Motion + Lenis animations, persistent theme preference, responsive layouts, keyboard focus rings, skip links, and `prefers-reduced-motion` support.

</details>

<details>
<summary><code>02</code> &nbsp; <strong>Controlled Anime Discovery (AniList GraphQL API)</strong></summary>

- Routed exclusively through AnimeHub's Express backend (`server/services/anilistService.js`) querying `https://graphql.anilist.co` using `idMal` to preserve MyAnimeList-compatible `/anime/:malId` routes, merchandise associations, and MongoDB reviews.
- Built with strict query validation, SFW filtering (`isAdult: false` and adult-genre exclusion), deterministic MAL-ID ↔ AniList genre mapping, GraphQL query batching, bounded in-memory LRU/TTL caching, duplicate-request coalescing, adaptive pacing for AniList's live `30 req/min` limit, bounded timeouts, and single retry with `Retry-After` backoff.
- Homepage showcase (Featured spotlight, Currently Airing, Most Popular) decoupled from both the external-API-independent cinematic hero and the MongoDB boutique showcase.
- Directory search, genre filtering, format/status filters, sorting, pagination, and full anime detail pages with cover/banner artwork, studio/source metadata, related titles, and community recommendations.

</details>

<details>
<summary><code>03</code> &nbsp; <strong>Community Anime Reviews &amp; Ratings</strong></summary>

Authenticated members can create, edit, and delete one review (1–5 star rating, title, comment) per AniList-verified anime title, with server-calculated average rating and review count.

</details>

<details>
<summary><code>04</code> &nbsp; <strong>Curated Merchandise Storefront (INR / Integer Paise)</strong></summary>

- 12 demonstration collectibles across 5 categories (`Figures`, `Artbooks`, `Apparel`, `Soundtracks`, `Accessories`) backed by MongoDB Atlas and served via `<picture>` as optimized WebP (`/images/merch/*.webp`, `655 KB` total — 92.2% smaller than the `8.16 MB` JPEG originals retained as fallbacks).
- Category, search, price/availability sorting, quick-view modal (bottom sheet on mobile), and pagination.
- All authoritative prices and totals are stored and calculated in **integer paise** on the server and formatted in INR (`₹`) on the client.

</details>

<details>
<summary><code>05</code> &nbsp; <strong>Shopping Cart &amp; Wishlist (Guest + Authenticated Sync)</strong></summary>

- Persistent MongoDB cart and wishlist for signed-in users.
- Guest carts and guest wishlists store only IDs/quantities in `localStorage`, hydrate live product details/prices/stock from MongoDB (`/api/products/lookup`), and merge idempotently into MongoDB on login (`POST /api/cart/merge`, `POST /api/wishlist/merge`) without duplicates, clearing local storage only after confirmed server sync.

</details>

<details>
<summary><code>06</code> &nbsp; <strong>Transactional Simulated Checkout &amp; Order History</strong></summary>

- Multi-document MongoDB ACID transactions (`mongoose.startSession()` + `session.withTransaction()`) perform deterministic sorted product validation, conditional atomic stock decrements (`stock: { $gte: quantity }`), server-authoritative paise calculation, immutable item snapshots (`titleSnapshot`, `slugSnapshot`, `pricePaiseSnapshot`, `imageUrlSnapshot`, `lineTotalPaise`), order creation, and exact purchased-quantity cart deduction.
- Fails safely (`503 TRANSACTIONS_UNAVAILABLE`) if connected to a non-replica-set MongoDB topology rather than falling back to non-atomic writes.
- Per-user unique `idempotencyKey` prevents duplicate orders across retries/double-clicks while allowing intentional repeat orders of identical products.
- Sends confirmed `expectedItems` snapshot so concurrent cart edits in another tab never silently wipe newly added items or charge for unexpected cart additions.
- Private per-user order history (`/orders`) persisted across sessions.

</details>

<details>
<summary><code>07</code> &nbsp; <strong>Protected Admin Dashboard (<code>/admin</code>)</strong></summary>

- Server-enforced `requireAuth` + `requireAdmin` middleware verifying `role: "admin"` directly from MongoDB on every `/api/admin/*` request.
- Real MongoDB catalog, order, review, user, and simulated revenue summary metrics.
- Create/edit products, update stock or availability, safe deactivation (`isActive: false`) when a product is referenced by past orders, and validated order status transitions with atomic stock restoration on cancellation.

</details>

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19 (JavaScript/JSX), Vite 8, React Router 7, Tailwind CSS v4, Lucide React, Motion (`motion/react`), Lenis |
| **Backend** | Node.js (>=20), Express.js (JavaScript ESM), `cookie-parser`, `dotenv` |
| **Database** | MongoDB Atlas, Mongoose 9 (ACID transactions via replica set) |
| **Authentication & Security** | `HttpOnly` JWT cookies (`SameSite=Lax`, `Secure` in production), `bcryptjs`, CSRF `Origin`/`Referer` + `Sec-Fetch-Site` validation, rate limiting on auth endpoints |
| **External Data** | AniList GraphQL API (`https://graphql.anilist.co`, backend-controlled, SFW-filtered, `idMal`-mapped) |
| **Deployment Target** | Single-project Vercel deployment (static Vite SPA + `/api/index.js` Express serverless function) |

## Architecture & Directory Structure

```mermaid
flowchart LR
    UI[React + Vite] -->|/api| API[Express]
    API --> DB[(MongoDB Atlas)]
    API --> AL[AniList GraphQL]
    classDef ink fill:#18181b,stroke:#52525b,color:#fffaf0
    classDef paper fill:#fff8eb,stroke:#a89c89,color:#231e19
    classDef accent fill:#b32d15,stroke:#b32d15,color:#ffffff
    class UI ink
    class API accent
    class DB,AL paper
```

```text
animehub/
├── api/
│   └── index.js                # Vercel serverless entry exporting Express app (no app.listen)
├── public/
│   └── images/merch/           # 12 static demonstration merchandise images
├── server/
│   ├── app.js                  # Express app factory, security headers, CSRF & API router
│   ├── config/                 # env.js (strict env parsing), db.js (cached Mongoose connection)
│   ├── controllers/            # anime, auth, product, cart, wishlist, review, order, admin
│   ├── middleware/             # auth.js, security.js, rateLimit.js, errorHandler.js
│   ├── models/                 # User, Product, Cart, Wishlist, Order, AnimeReview
│   ├── routes/                 # /api/health, /api/auth, /api/anime, /api/products, /api/cart,
│   │                           # /api/wishlist, /api/reviews, /api/orders, /api/admin
│   ├── seed/seedProducts.js      # Explicit, idempotent 12-item catalog seeder
│   ├── services/anilistService.js# Validated AniList GraphQL client with LRU cache, coalescing & adaptive pacing
│   └── utils/                  # auth.js (JWT cookies), response.js (consistent JSON envelope)
├── src/
│   ├── api/                    # Frontend API clients & safe error normalization
│   ├── components/             # Layout shell, UI primitives, anime & store components
│   ├── context/                # ThemeContext, AuthContext, CartContext, WishlistContext
│   ├── hooks/                  # useDebouncedValue
│   ├── pages/                  # Home, Discover, AnimeDetail, Store, ProductDetail, Cart,
│   │                           # Checkout, Orders, Wishlist, Login, Register, Admin, About, NotFound
│   └── utils/currency.js       # Authoritative integer paise -> INR formatting helpers
├── server.js                   # Local dev (Express + Vite middleware) & Node prod server
├── vercel.json                 # Vercel build output and API/static/SPA rewrite rules
└── .env.example                # Environment variable template
```

## Local Development Setup

### Prerequisites
- **Node.js** `>= 20.0.0` and **npm**
- A **MongoDB Atlas** cluster (M0 Free Tier replica set supports multi-document ACID transactions required by checkout and cancellation)

### Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Fill in the required variables in `.env`:

   | Variable | Required | Default | Purpose |
   | --- | --- | --- | --- |
   | `MONGODB_URI` | **Yes** | — | MongoDB Atlas SRV connection string including database name (e.g. `/animehub`) |
   | `JWT_SECRET` | **Yes** | — | Long random signing secret for `HttpOnly` JWT session cookies (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
   | `NODE_ENV` | No | `development` | Set to `production` in production (`Secure` cookies enabled automatically) |
   | `PORT` | No | `3000` | Port for local `server.js` |
   | `CLIENT_URL` | No | *(empty)* | Optional explicit frontend origin override; unnecessary for same-origin localhost or single-project Vercel |
   | `EMBEDDED_PREVIEW_COOKIES` | No | *(auto in AI Studio dev)* | Leave empty/false in standard production (`SameSite=Lax`). Set `"true"` only if intentionally hosting inside a cross-site HTTPS preview iframe (`SameSite=None; Secure; Partitioned`). |
   | `ANILIST_API_URL` | No | `https://graphql.anilist.co` | Endpoint for the AniList GraphQL API |

3. **Seed the 12 demonstration merchandise items (explicit, idempotent):**
   ```bash
   npm run seed
   ```
   Running `npm run seed` never overwrites edited prices or stock levels of existing products and safely inserts any missing catalog entries. Startup auto-seeding is intentionally disabled.

4. **Start the local development server (Express + Vite on port 3000):**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

5. **Lint and build:**
   ```bash
   npm run lint
   npm run build
   ```

## Promoting an Admin Account (MongoDB Atlas)

AnimeHub never ships hardcoded admin credentials and always assigns `role: "user"` on public registration (`POST /api/auth/register`). To enable `/admin` for your account:

1. Register a normal account through `/register`.
2. In **MongoDB Atlas**, open **Browse Collections** → `animehub` → `users`.
3. Locate your user document by `email`, edit `"role": "user"` to `"role": "admin"`, and save.
4. Refresh `/admin`. `requireAdmin` verifies the role directly against MongoDB on every request.

## Deploying to Vercel (Single Project)

<details>
<summary><b>Show deployment steps</b></summary>
<br>

AnimeHub is configured for single-project Vercel deployment (`vercel.json` + `api/index.js`):

1. Push this repository to GitHub (verify `.env` is ignored and never committed).
2. Import the repository into **Vercel**:
   - **Build Command:** `npm run build` (preconfigured in `vercel.json`)
   - **Output Directory:** `dist` (preconfigured in `vercel.json`)
3. Add the required Environment Variables in Vercel Project Settings:
   - `MONGODB_URI` (MongoDB Atlas URI pointing to your `animehub` database)
   - `JWT_SECRET` (cryptographically random secret)
   - `NODE_ENV=production`
   - *(Optional)* `ANILIST_API_URL=https://graphql.anilist.co`
   - *(Leave `CLIENT_URL` empty for same-origin Vercel deployment unless routing through a separate custom origin.)*
4. In **MongoDB Atlas → Network Access**, allow Vercel serverless outbound IP access (for student/portfolio deployments, `0.0.0.0/0` is commonly used alongside strong database credentials and TLS).
5. Run `npm run seed` once locally against the target Atlas `MONGODB_URI` to populate the 12 demonstration storefront products.
6. Deploy and verify `GET /api/health?db=true` returns `{ "success": true, "data": { "status": "ok", "database": { "reachable": true } } }`.

</details>

## Post-Deployment & Local Live Verification Checklists

<details>
<summary><b>Show verification checklists</b></summary>
<br>

### 1. Live AniList GraphQL API Smoke Verification
Live connectivity to `https://graphql.anilist.co` is verified against the running Express API. You can re-run these checks locally (`npm run dev`) or after deploying to Vercel:

1. **Homepage (`/`):** Confirm the cinematic hero loads locally stored WebP artwork while the live Currently Airing and Most Popular sections populate from AniList.
2. **Directory (`/anime`):** Test keyword search (e.g. `Naruto`, `Dragon Ball`), genre filter selection, format/status/sort dropdowns, and Next/Previous pagination.
3. **Anime Detail (`/anime/:malId`):** Open any anime card (or hero link such as `/anime/38000`) and confirm synopsis, score/rank/studio/episode/source metadata, cover & banner artwork, related titles, and recommendations render properly.
4. **AniList-Verified Community Reviews:** Sign in on an anime detail page, submit a 1–5 star review, edit it, refresh the page to confirm persistence in MongoDB Atlas, and delete it.
5. **API Smoke Checks (optional curl):**
   ```bash
   curl -i http://localhost:3000/api/anime/home
   curl -i "http://localhost:3000/api/anime?q=naruto&page=1&limit=6"
   curl -i http://localhost:3000/api/anime/genres
   curl -i http://localhost:3000/api/anime/38000
   ```

### 2. Manual Browser Visual, Accessibility & E-Commerce QA Checklist
- [ ] Desktop (`1280px+`) and mobile (`375px–430px`) layout checks across all pages without horizontal overflow or overlapping controls.
- [ ] Dark theme and light theme toggle persistence across reloads, checking text contrast, borders, and error alert visibility.
- [ ] Keyboard navigation (`Tab` / `Shift+Tab`) through header links, skip link, filters, forms, cart controls, and admin actions with visible focus outlines.
- [ ] Guest cart addition → login → automatic idempotent merge into MongoDB cart → reload persistence.
- [ ] Simulated checkout (`/checkout`): submit order, confirm stock decrements, order appears in `/orders`, and placing a second intentional order for the same item succeeds.
- [ ] Admin dashboard (`/admin`): verify non-admin receives access guidance, promoted admin can view metrics, create/edit/deactivate a product, and advance or cancel an order (confirming stock restoration on cancel).
- [ ] Unknown route (`/nonexistent-page`) renders the `404` page, while unknown API route (`/api/nonexistent`) returns JSON `404` rather than HTML.

</details>

## Known Limitations & Current Verification Status

- **Live AniList & MongoDB Connectivity:** Verified live end-to-end against `https://graphql.anilist.co` and MongoDB Atlas (`/api/anime/home`, `/api/anime/genres`, `/api/anime`, `/api/anime?q=naruto`, `/api/anime/38000`, genre/format/status/sort/pagination combinations, all 6 hero `malId`s, all 10 unique seeded merchandise `malId`s, and authenticated review CRUD).
- **Live Vercel Deployment:** Configuration (`vercel.json`, `api/index.js`, `npm run build`) has been audited statically and locally, but **live Vercel deployment has not yet been executed**.
- **Manual Browser Visual QA:** Automated headless browser rendering was unavailable in the development container; visual and interactive browser verification of the Discover, Detail, and Hero pages should be completed via the checklist above.
- **Serverless In-Memory Controls:** Both AniList LRU/TTL caching/pacing (`server/services/anilistService.js`) and auth rate limiting (`server/middleware/rateLimit.js`) are process-local in-memory structures. On multi-instance serverless platforms like Vercel, each warm function instance tracks its own cache and pacing independently rather than sharing distributed global state (intentionally avoiding Redis/external cache infrastructure for a student portfolio architecture); under heavy concurrent traffic across multiple cold/warm instances, AniList's live `30 req/min` IP-level limit could still trigger `429` responses, which the service surfaces cleanly with `Retry-After`.
- **Cookie Policy (`SameSite=Lax` Default + Preview Support):** Standard local development (`SameSite=Lax; HttpOnly`) and production HTTPS (`SameSite=Lax; Secure; HttpOnly`) preserve first-party cookie protection. Explicit embedded preview environments (`EMBEDDED_PREVIEW_COOKIES=true` or AI Studio dev preview `APP_URL`) emit `SameSite=None; Secure; Partitioned; HttpOnly` without trusting incoming forwarded headers, and the client verifies cookie persistence after login to warn clearly if a browser blocks third-party cookies inside an iframe.
- **Public Demonstration Store Safety:** Stock quantities are shared across demo visitors; admins can restock any item anytime via `/admin` (`PATCH /api/admin/products/:productId`) or cancel demonstration orders to restore stock atomically.

## Developer & Author

- **Name:** Sithiswaran
- **Role:** Creator & Full-Stack Developer
- **Education:** B.E. Computer Science and Engineering, 2027
- **Portfolio:** [sithiswaran.github.io/software-developer-portfolio-website](https://sithiswaran.github.io/software-developer-portfolio-website/)
