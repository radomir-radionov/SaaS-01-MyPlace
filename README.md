# Page-Builder (MyPlace) — Next.js 16

A full-stack platform for small businesses and sellers, rewritten on **Next.js 16** with the App Router. Each seller gets a public page with their main info, services, and products; customers can view and book or order from one place.

This rewrite was guided by **Context7** for up-to-date Next.js 16 documentation (App Router, root layout, Route Handlers with async `params`).

## Tech Stack

| Layer       | Technology                          |
| ----------- | ----------------------------------- |
| Framework   | Next.js 16 (App Router)             |
| Frontend    | React 19, TypeScript                |
| Backend     | Next.js Route Handlers              |
| Database    | PostgreSQL (Supabase)               |
| Data access | `@supabase/supabase-js` (server)   |
| Validation  | Zod                                 |
| UI          | Radix UI, Tailwind CSS              |
| Data client | TanStack Query                      |

## Project Structure

```
Page-Builder/
├── src/
│   ├── app/
│   │   ├── api/                    # Route Handlers → /api/* (thin; call domains)
│   │   │   ├── businesses/
│   │   │   ├── services/
│   │   │   └── products/
│   │   └── [locale]/               # Localized routes (marketing, business, dashboard, …)
│   ├── domains/                    # Domain-driven modules (see Architecture)
│   │   ├── business/
│   │   │   ├── server/             # Supabase persistence (server-only)
│   │   │   ├── schemas/            # Zod + DTO types for this domain
│   │   │   ├── components/         # Business UI (public page, dashboard shell)
│   │   │   ├── queries/            # TanStack Query + fetch to /api
│   │   │   └── mutations/
│   │   └── marketing/
│   │       └── components/         # Site chrome (e.g. navbar)
│   ├── shared/
│   │   ├── assets/                 # Static assets (optional)
│   │   ├── components/ui/          # Design system (shadcn-style)
│   │   ├── lib/                    # Shared utilities (add files/folders as needed; not a fixed template)
│   │   ├── i18n/                   # next-intl routing, request, navigation; language switcher
│   │   └── messages/               # Translation JSON (en, ru, …)
├── supabase/
│   └── migrations/                 # SQL migrations (Supabase CLI)
├── configs/                        # Tailwind, PostCSS, ESLint, Vitest, Cypress
├── next.config.ts                  # Next.js (must stay at repo root)
├── tsconfig.json                   # TypeScript / Next (must stay at repo root)
└── package.json
```

## Documentation

Human-readable guides with flow diagrams live in [`docs/`](docs/):

| Doc | Topic |
| --- | --- |
| [docs/README.md](docs/README.md) | Index + architecture overview |
| [docs/routing.md](docs/routing.md) | Locales, route groups, proxy, session gates |
| [docs/auth.md](docs/auth.md) | Cookie sessions, `/api/auth/*` |
| [docs/seo.md](docs/seo.md) | Metadata, sitemap, robots, indexability |
| [docs/api-resources.md](docs/api-resources.md) | Every `/api/*` resource with flows |
| [docs/moderation.md](docs/moderation.md) | Catalog status, reports, support inbox |
| [docs/roles.md](docs/roles.md) | Guest/client/owner/admin matrix |
| [docs/seller-pages.md](docs/seller-pages.md) | Owner `/pages` workspace |
| [docs/database.md](docs/database.md) | Postgres schema & access model |
| [docs/testing.md](docs/testing.md) | Vitest + Cypress |

## Architecture

- **Domains** under `src/domains/<name>/` own UI (`components/`), client data access (`queries/`, `mutations/`), and server persistence (`server/`). Route Handlers under `src/app/api/` stay the **only** HTTP API surface; they validate input (Zod) and delegate to `server/` modules. **Supabase** (service-role server client from `src/shared/lib/supabase/`) is used **only** inside domain `server/` and Route Handlers—never in Client Components.
- **Why not `src/app/domains/.../route.ts`?** Nesting Route Handlers under arbitrary `app/` paths would change URL structure. Keeping `api/` at `src/app/api/` preserves stable `/api/*` URLs while domains stay as plain TypeScript folders.
- **Shared UI** lives in `src/shared/components/ui`; **shared utilities** in `src/shared/lib` (including Supabase admin client and TanStack root provider). **Business** Zod schemas and DTO types live in `src/domains/business/schemas/`.
- Full rule set: [.cursor/rules/architecture.mdc](.cursor/rules/architecture.mdc).
- Feature flows + REST (auth, business, marketing): [.cursor/rules/features/](.cursor/rules/features/).
- User roles and access: [.cursor/rules/features/roles.mdc](.cursor/rules/features/roles.mdc) (router: [feature-context-router.mdc](.cursor/rules/feature-context-router.mdc); keep **rules + docs** current via [rules-sync.mdc](.cursor/rules/rules-sync.mdc)). Consumer/chat archived — [docs-busness/total.md](docs-busness/total.md).

## Data Model

- **Businesses** — slug, name, email, description, category, address, phone, hours, logo, banner, social links, `page_active`.
- **Services / Products** — businessId, name, description, price (services also duration), category, image, **`status`** (`pending` / `active` / `rejected` / `hidden`).
- **Profiles** — role, **`status`** (`active` / `banned`).

See [docs/database.md](docs/database.md) and [docs/moderation.md](docs/moderation.md).

## API (Route Handlers)

Base path: `/api`.

| Resource   | Methods | Notes |
| ---------- | ------- | ----- |
| Businesses | POST, GET by id or `slug/:slug`, PUT by id | |
| Services   | POST, GET `?businessId=`, GET by id, PUT, DELETE | |
| Products   | POST, GET `?businessId=`, GET/PUT/DELETE by id | |

Request/response bodies are validated with Zod via shared insert schemas. In Next.js 16, dynamic route `params` in Route Handlers are **Promises** and must be awaited.

## Running the App

**Prerequisites:** Node.js 22.12+ or 24+ (CI uses Node 24).

Without `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (or the legacy equivalents), the app serves **in-memory demo data** for `demo-salon`, `demo-tattoo`, and `demo-craftsman`. To use a real database, create a Supabase project, apply migrations, then set env vars below.

```bash
cd Page-Builder
npm install
```

**Development (Next.js 16 uses Turbopack by default)**

```bash
npm run dev
```

Check the terminal for the actual URL (e.g. `Local: http://localhost:3000`). If port 3000 is already in use, Next.js uses the next free port (often **3001**) — use that URL in the browser and add the same port to Supabase OAuth redirect URLs if you test Google sign-in locally.

**Production**

```bash
npm run build
npm run start
```

## Tests

### Unit and API tests (Vitest)

```bash
npm run test
npm run test:watch
npm run test:coverage
```

Coverage reports **~99% lines / ~88% branches** across Route Handlers plus schemas/guards and `test/route-handler-helpers.ts` (`npm run test:coverage`). CI enforces global floors (98% lines, 97% statements, 87% branches, 99% functions) and stricter per-path thresholds on `src/app/api/_lib/*`, domain schemas, `user-role.ts`, and `auth-paths.ts`. UI/components are exercised via Cypress, not Vitest line coverage.

Route Handler tests live next to each `route.ts` under `src/app/api/**` and use shared helpers in `test/route-handler-helpers.ts`.

### End-to-end tests (Cypress)

Run Cypress with an auto-started dev server:

```bash
npm run e2e
```

Open Cypress UI:

```bash
npm run e2e:open
```

**E2E spec groups** (`cypress/e2e/`):

| Spec | Coverage |
| ---- | -------- |
| `public-smoke`, `auth-guards` | Guest catalog + protected-route redirects |
| `guest-marketing`, `guest-catalog`, `guest-business`, `guest-catalog-guards` | Marketing shell, search/filters, business read-only, contact-out, catalogue guards, item pages |
| `auth-ui`, `signed-in-profile` | Sign-in/sign-up surfaces, signed-in redirect, profile, signed-in contact |
| `authenticated-user-flows`, `owner-catalog`, `owner-claim-demo`, `owner-workspace` | Seller workspace, create page, demo claim, catalog categories/items (requires E2E owner user) |
| `locale` | Default Russian routing, `/en`, settings language switch |

Archived consumer/chat flows are out of the live suite (owner-only MVP — see [`docs-busness/core.md`](docs-busness/core.md)).

**Authenticated E2E environment variables** (dedicated test Supabase project — not production):

| Variable | Purpose |
| -------- | ------- |
| `E2E_OWNER_EMAIL` | Seeded owner test user |
| `E2E_OWNER_PASSWORD` | Owner password |

- **CI:** set repository secrets `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`), and `E2E_OWNER_*` — the workflow passes them as env vars (no `.env.local` file).
- **Local (same as CI):** put Supabase + `E2E_*` in `.env` or `.env.local`, then `npm run e2e` — loads env, seeds users, verifies sign-in, sets `CI=true`, and runs authenticated specs.
- **Local guest-only:** `npm run e2e:guest` skips authenticated suites.

**Test Supabase seed (recommended):**

1. Apply migrations from `supabase/migrations/`.
2. Shared preview demos (`demo-salon`, `demo-tattoo`, `demo-craftsman`) stay unowned and read-only in the owner editor.
3. Set `E2E_OWNER_EMAIL` / `E2E_OWNER_PASSWORD` in `.env.local` or GitHub Actions secrets (same dedicated test project as `SUPABASE_URL`).
4. Provision or sync Auth users from those credentials:

   ```bash
   node scripts/seed-e2e-users.mjs
   node scripts/verify-e2e-auth.mjs
   ```

   CI runs both before Cypress. A `401` on `/api/auth/sign-in-password` means the user does not exist in that Supabase project or the password does not match — re-run the seed script or fix the secrets.
5. Reset demo claim state between runs if tests mutate shared data.

**Manual staging checklist** (not automated in CI):

- Google OAuth full browser redirect flow
- Reset-password page with URL hash tokens
- Platform admin (`app_metadata.platform_admin`) seller overview

## Supabase

1. Create a project at [https://supabase.com](https://supabase.com).
2. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and link the repo, or run SQL from `supabase/migrations/` in the Supabase SQL editor to create tables.
3. Set environment variables (e.g. in `.env.local`):

| Variable | Where |
| -------- | ----- |
| `SUPABASE_URL` | Project URL (**server**; used by admin client in Route Handlers and auth middleware) |
| `SUPABASE_PUBLISHABLE_KEY` | **Server** anon/publishable key from **Project Settings → API** — required with `SUPABASE_URL` for `@supabase/ssr` cookie sessions and Google OAuth. If either is unset, middleware skips session refresh and auth redirects. |
| `SUPABASE_SECRET_KEY` | **Server only** — must be the **service_role** JWT from **Project Settings → API** (not the anon or publishable key). Wrong keys are rejected by `getSupabaseAdmin()` with a console warning and the app falls back to in-memory demo data so local `/api/*` calls do not return `permission denied for table …`. |

Legacy fallbacks (still supported): `NEXT_PUBLIC_SUPABASE_URL` for URL, `SUPABASE_SERVICE_ROLE_KEY` for the secret.

Never expose `SUPABASE_SECRET_KEY` to the client or `NEXT_PUBLIC_*`.

Before using a Supabase project for production, apply the RLS hardening migration and run the checks in [docs/supabase-production-rls.md](docs/supabase-production-rls.md).

Google OAuth: add your site URLs under Supabase **Authentication → URL configuration → Redirect URLs**, including `http://localhost:3000/auth/callback` (default locale) and `http://localhost:3000/ru/auth/callback` (and production equivalents). The app builds the OAuth return path with `withLocalePrefix` so English has no URL prefix (`localePrefix: "as-needed"`).

## Configuration

- **Port:** `PORT` (default 3000).
- **Supabase:** `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` for live auth + data (or the legacy names above); omit URL + publishable to skip middleware auth gating; omit URL + service secret to use demo API data. The server secret must be the **service_role** key; other JWT roles are ignored for the admin client (see Supabase table in this file).
- **Google Analytics 4:** set `NEXT_PUBLIC_GA_MEASUREMENT_ID` to your GA4 measurement ID (`G-…`). The tag is always present in production HTML with **Consent Mode** defaults (`denied`); tracking starts only after the visitor accepts analytics cookies. Custom events: `trackGaEvent` from `@/domains/marketing/lib/google-analytics`.
- **Yandex Metrica:** set `NEXT_PUBLIC_YANDEX_METRIKA_ID` to your counter ID (numeric). Same analytics-cookie consent gate as GA4. Custom goals: `trackYandexMetrikaGoal` from `@/domains/marketing/lib/yandex-metrika`.

## Routes

- `/` — Home (catalog search for guests/clients; owner overview when signed in)
- `/about` — About
- `/monetization` — Donations and custom work
- `/settings` — Language preferences
- `/profile` — Profile (owners)
- `/your-page` — Owner public page preview
- `/business/[slug]` — Public business page + booking
- `/sign-in`, `/sign-up` — Auth

## License

MIT

_(2026-05-11: no-op README bump to verify Vercel + GitHub integration.)_
