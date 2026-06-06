# Auth — how it works (short)

Supabase Auth with **cookie sessions**. The browser does **not** sign in directly with the Supabase JS client (except reset-password recovery). Sign-in, sign-up, and sign-out go through **`/api/auth/*`** with `credentials: "include"`.

**Interview soundbite:** “We use Supabase cookie sessions with a BFF-style auth API: the client never holds secrets, middleware only refreshes sessions, the shell is public, and authorization is enforced in Route Handlers with session + profile role checks.”

---

## Main flow

```mermaid
flowchart LR
  UI[Auth forms / shell UI]
  API["/api/auth/*"]
  SB[(Supabase Auth)]
  Cookie[HTTP cookies]
  Proxy[src/proxy.ts]

  UI -->|fetch| API
  API --> SB
  SB --> Cookie
  Proxy -->|refresh session| Cookie
  UI -->|GET /api/auth/me| API
```

1. **User signs in** (email/password, Google, or sign-up) → client mutation → `POST /api/auth/...` → Supabase sets **auth cookies**.
2. **Every page load** → `src/proxy.ts` runs next-intl, then **`updateSession`** ([`src/shared/lib/supabase/auth/middleware.ts`](../src/shared/lib/supabase/auth/middleware.ts)) refreshes the session when auth cookies exist.
3. **App knows who you are** → TanStack Query calls **`GET /api/auth/me`** → `{ user: PublicUser }` or `{ user: null }` (guest is **not** 401).
4. **Mutations that need a user** → Route Handlers call `getSessionUser()` / `requireSessionUser()` → **401/403** if missing or wrong role.

---

## Session — what it is

**Session** = Supabase Auth **login state** in **HTTP cookies** (not React state or `localStorage`).

| Layer | What you get |
| ----- | ------------ |
| **Browser** | HttpOnly cookies named like `sb-<project-ref>-auth-token` (sometimes chunked `.0`, `.1`). Opaque to JS. Detected via [`hasSupabaseAuthCookies`](../src/shared/i18n/auth-paths.ts) (`name` includes `auth-token`). |
| **Server (`getSessionUser`)** | `supabase.auth.getUser()` → Supabase **`User`**: `id`, `email`, `user_metadata` (e.g. `account_kind`, display name), `app_metadata` (e.g. `platform_admin`). |
| **UI (`GET /api/auth/me`)** | **`PublicUser`**: identity + **`role`** / **`subscriptionTier`** from **`public.profiles`** (not stored in the cookie). |

The cookie holds **access + refresh tokens** (managed by `@supabase/ssr`). It does **not** include product role, subscription, or the service-role key.

**Exception:** [`reset-password`](../src/app/[locale]/auth/reset-password/page.tsx) may call `getSession()` in the browser so recovery tokens in the URL **hash** can be read; everything else uses server `getUser()`.

---

## When the session is refreshed

The app does **not** implement its own “token about to expire?” timer. Refresh follows the Supabase SSR pattern:

| Trigger | Behavior |
| ------- | -------- |
| **Every page navigation** (proxy matcher: not `/api`, not `_next`, not static files) | [`src/proxy.ts`](../src/proxy.ts) → [`updateSession`](../src/shared/lib/supabase/auth/middleware.ts): if auth cookies exist → `getUser()` → Supabase validates/refreshes JWTs → updated cookies via `setAll()` (copied onto redirects). |
| **Sign-in / sign-up / OAuth callback** | Auth routes or callback exchange credentials → **new** cookies. |
| **Some `/api/auth/*` handlers** | Same cookie client; may refresh when the cookie store is writable. |

**Decision logic:**

```
Request (page)
  → auth cookies?  NO  → skip getUser() (guest)
  → auth cookies?  YES → getUser() (Supabase refreshes if needed)
```

**Not refreshed on proxy:** requests with **no** auth cookies (anonymous). **`/api/*`** skips the proxy; only routes that use the cookie Supabase client can refresh there.

**Expired/invalid refresh token:** `getUser()` returns no user → treated as signed out (`/api/auth/me` → `{ user: null }`; redirect to sign-in only when `isProtectedPath()` is true — currently shell routes are public).

---

## Where things live

| Layer | Path | Role |
| ----- | ---- | ---- |
| Proxy | [`src/proxy.ts`](../src/proxy.ts) | Locale + session refresh |
| Session middleware | [`src/shared/lib/supabase/auth/middleware.ts`](../src/shared/lib/supabase/auth/middleware.ts) | `getUser()`, redirects, cookie copy on redirect |
| Cookie Supabase client | [`src/shared/lib/supabase/auth/server.ts`](../src/shared/lib/supabase/auth/server.ts) | Used by `/api/auth/*` and callback |
| Auth API | [`src/app/api/auth/`](../src/app/api/auth/) | Sign-in, sign-up, sign-out, me, profile, … |
| Auth domain (UI) | [`src/domains/auth/`](../src/domains/auth/) | Forms, mutations, `useCurrentUser`, schemas |
| OAuth callback | [`src/app/[locale]/auth/callback/route.ts`](../src/app/[locale]/auth/callback/route.ts) | **Only** place that exchanges PKCE `code` |
| Path helpers | [`src/shared/i18n/auth-paths.ts`](../src/shared/i18n/auth-paths.ts) | Locale paths, `next` sanitization, auth-surface rules |
| Service role (data) | [`src/shared/lib/supabase/supabase-server.ts`](../src/shared/lib/supabase/supabase-server.ts) | Business DB behind `/api/*` — **not** for browser sign-in |

---

## Sign-in / sign-up / forgot-password

- Pages: [`(auth)/sign-in`](../src/app/[locale]/(auth)/sign-in/page.tsx), [`sign-up`](../src/app/[locale]/(auth)/sign-up/page.tsx), [`forgot-password`](../src/app/[locale]/(auth)/forgot-password/page.tsx).
- Client components call domain **mutations** → `fetch("/api/auth/...")`.
- **Email sign-up** sets `account_kind` (`client` | `owner`) in `user_metadata` and creates **`public.profiles`** (`role`, `subscription_tier`).
- **Google**: `POST /api/auth/sign-in-google` → `{ url }` → browser navigates to Google → redirect to **`/{locale}/auth/callback`** → session cookies → redirect to safe `next` or home.

**Already signed in?** Proxy redirects away from sign-in / sign-up / forgot-password (honors sanitized `?next=`).

---

## Current user in the UI

- Hook: [`useCurrentUser`](../src/domains/auth/queries/use-current-user.ts) → **`GET /api/auth/me`**.
- Returns `PublicUser` (id, email, name, role, subscription tier, avatar, platform admin flag, …) or `null` for guests.
- Guest vs signed-in UI is **client-side**; APIs enforce auth on writes.

---

## Protection model (important)

| What | Behavior |
| ---- | -------- |
| App shell `(shell)` routes | **Public** — `isProtectedPath()` always returns `false` |
| Proxy | Refreshes session; legacy `/dashboard` → shell paths; signed-in users leave auth pages |
| APIs | **`requireSessionUser` / `requireBusinessAccess`** on mutating routes |
| OAuth `code` | Exchanged **once** in callback route — **not** in middleware |

Browsing without login is allowed; creating/updating protected resources requires a session (and often a role check on `public.profiles` + business ownership).

---

## Password reset (exception)

[`reset-password`](../src/app/[locale]/auth/reset-password/page.tsx) uses the **browser** Supabase client ([`src/shared/lib/supabase/auth/client.ts`](../src/shared/lib/supabase/auth/client.ts)) so recovery tokens in the URL **hash** can be read client-side. Setting the new password uses **`POST /api/auth/update-password`**.

---

## Profile & roles

- **`PATCH /api/auth/profile`** — name, account kind, optional subscription tier (clients only for tier changes).
- **`POST /api/auth/profile/avatar`** — multipart upload → Storage + metadata.
- Product roles: **`client`**, **`owner`**, **`admin`** (admin not via public sign-up).
- **Platform admin** (internal): `app_metadata.platform_admin` in Supabase Dashboard — exposed as `isPlatformAdmin` on `/api/auth/me`.

---

## Environment

| Variable | Purpose |
| -------- | ------- |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Anon key for session cookies (middleware + server client) |
| `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY` | Server-only domain DB (never in browser) |

Google OAuth redirect URLs must include `https://…/{locale}/auth/callback` in the Supabase dashboard.

---

## API cheat sheet

| Method | Path |
| ------ | ---- |
| `GET` | `/api/auth/me` |
| `POST` | `/api/auth/sign-in-password`, `sign-up`, `sign-in-google`, `sign-out`, `forgot-password`, `update-password` |
| `PATCH` | `/api/auth/profile` |
| `POST` | `/api/auth/profile/avatar` |
| `GET` | `/[locale]/auth/callback` (OAuth, not under `/api`) |

---

## Deeper reference

Internal feature rule: [`.cursor/rules/features/auth.mdc`](../.cursor/rules/features/auth.mdc)  
Roles & UI gates: [`.cursor/rules/features/roles.mdc`](../.cursor/rules/features/roles.mdc)
