# User roles, flows, and access

This document defines **who can do what** in Page-Builder (MyPlace): product roles (`client`, `owner`, `admin`), consumer actions (reviews, cart, messages, subscription), UI navigation, and API enforcement.

**Related:** [Auth wiring (Supabase, env, file map)](../.cursor/rules/features/auth.mdc) · [Architecture](../.cursor/rules/architecture.mdc)

---

## Glossary

| Term | Meaning |
| ---- | ------- |
| **Guest** | No Supabase session (`GET /api/auth/me` → `user: null`). |
| **Follow** | Client subscribes to a **seller/business page** (Follow button on profile). **Client only**; stored in `localStorage` until a server API exists. |
| **Cart / selection** | Services/products added from a business catalogue. **Client only**; persisted in `localStorage` via `useClientCart()`. |
| **Subscribe** | Changing `profiles.subscription_tier` (free / pro / pro_plus). **Client only**; owners see tier read-only. |
| **Subscription product** | Having a tier row on `profiles` — **client** and **owner**; not guest or admin in UI. |

---

## Concepts (do not mix these up)

| Concept | Where it lives | Purpose |
| -------- | -------------- | -------- |
| **Product role** | `public.profiles.role` (`client` \| `owner` \| `admin`) | Global account type: browse as a customer vs manage listings. |
| **Account kind** | Supabase `user_metadata.account_kind` (`client` \| `owner`) | Chosen at sign-up or on profile; maps to product role (never `admin`). |
| **Business ownership** | `public.businesses.owner_user_id` | Which user may edit **that** listing (business row + its catalog). |
| **Platform admin** | Supabase `app_metadata.platform_admin` | Internal operators (developers); **not** the same as `profiles.role = 'admin'`. |

There is **no per-business member table** anymore; access is **global role** + **owner_user_id** on each business.

**Important:** `resolveUserRoleFromPublicUser(null)` returns `"client"` as a default for signed-out UI — use `isGuestUser()` and the `can*` helpers (or `useConsumerAccess()`) for guest vs signed-in rules.

---

## Consumer actions (guest vs client vs owner)

These rules apply on **public business pages**, **home catalog**, and related APIs.

| Action | Guest | Client | Owner | Admin |
| ------ | ----- | ------ | ----- | ----- |
| **Write a review** | no | **yes** | no | no |
| **Follow** business page | no | **yes** | no | no |
| **Add to cart** (book / purchase) | no | **yes** | no | no |
| **Send a message** (contact owner) | **yes** | **yes** | no | no |
| **Subscribe** (change `subscription_tier`) | no | **yes** | no | no |
| **Has subscription product** (tier shown on profile) | no | **yes** | **yes** | no |

### Implementation status

| Action | UI | API / persistence |
| ------ | -- | ----------------- |
| Reviews | `BusinessReviewComposeGate` — form or sign-in CTA | `POST .../reviews` → `requireClientRole()` |
| Follow | Follow button on business profile; **sidebar `/following`** (guest: sign-in CTA) | `localStorage` key `myplace-followed-business-slugs` |
| Cart | Catalogue “Book/Purchase”, selection bar, **sidebar `/cart`** (guest: sign-in CTA) | `localStorage` key `myplace-client-cart-items` via `useClientCart()` |
| Message | Message button when allowed; “coming soon” toast | Not persisted yet |
| Subscribe | Pricing + profile plan picker; owner read-only tier | `PATCH /api/auth/profile` blocks non-client tier changes |

### Consumer flow (client path)

```mermaid
flowchart TD
  browse[Browse catalog / business page]
  follow[Follow business page]
  msg[Send message]
  cart[Add to cart]
  review[Write review]
  sub[Change subscription]

  browse --> follow
  browse --> msg
  browse --> cart
  browse --> review
  browse --> sub

  follow -->|client only| follows[(localStorage follows)]
  msg -->|guest or client| soon[Coming soon UI]
  cart -->|client signed in| cartLs[(localStorage cart items)]
  review -->|client signed in| api[POST reviews API]
  sub -->|client signed in| profile[PATCH profile tier]
```

### UI enforcement pattern

1. **Hide** controls when the role never qualifies (`showMessage` on `BusinessProfileCard`).
2. **Toast + early return** when a signed-in user has the wrong role (owner tapping cart, etc.).
3. **Sign-in CTA** when the action requires a session (reviews, cart for guests).

Use **`useConsumerAccess()`** in client components:

```ts
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";

const { canAddToCart, isGuest, canSubmitReview } = useConsumerAccess();
```

Pure helpers (no hook) live in `src/domains/auth/user-role.ts`.

### API enforcement (consumer)

| Endpoint | Rule |
| -------- | ---- |
| `POST /api/businesses/:id/reviews` | `requireClientRole()` — session + `profiles.role = client` |
| `PATCH /api/auth/profile` (`subscriptionTier`) | Session + `profiles.role = client` |

---

## Role definitions

### Guest (not signed in)

- **Browse** the public shell: home (catalog), about, pricing, settings (non-destructive).
- **Read** businesses, services, products, reviews via `/api/*` GET.
- **Cannot** write reviews, use cart, subscribe, or open `/profile` (redirected to sign-in).
- **Can** use message (when implemented).
- **Cannot** follow a business page (client-only).

### Client (`profiles.role = 'client'`)

Default for sign-up when account kind is **client**.

| Area | Abilities |
| ---- | --------- |
| Browse | Same shell as guest, plus signed-in profile UI. |
| Consumer | Reviews, cart, message, subscribe (see table above). |
| Profile | Display name, avatar, subscription tier; can switch account kind to **owner**. |
| Seller | **No** owner nav (`/pages`, `/your-page`); redirected away if visiting those paths. |
| API writes | No business/service/product mutations. |

### Owner (`profiles.role = 'owner'`)

Chosen at sign-up as **owner**, or switched later on profile.

| Area | Abilities |
| ---- | --------- |
| Browse shell | Home, profile, pricing, settings, about — same layout family as **client**. |
| Consumer | No reviews, cart, message, or subscribe. Subscription **tier shown read-only** on profile. |
| Seller nav | **Pages** (`/pages`, `/pages/[slug]`), **Your page** (`/your-page`) when `hasOwnerNavAccess` is true. |
| Overview | Seller overview (`/overview`). |
| Listings | Create businesses, claim demo page, list owned (`GET /api/businesses/mine`). |
| Per business | **Only if** `businesses.owner_user_id = user.id`: update business, mutate catalog. |
| Profile | Can switch account kind back to **client** (downgrades global role). |

**Note:** Owner nav for “manage listings” also requires at least one owned business for workspace actions (`canManageListings` in dashboard context).

### Admin (`profiles.role = 'admin'`)

**Not** available on public sign-up. Set manually in Supabase.

| Area | Abilities |
| ---- | --------- |
| Shell | **Seller overview shell** (not the client/owner “browse shell”). |
| Consumer | Same restrictions as owner for browse actions; **no** subscription block on profile. |
| Catalog API | `mutate_catalog` on **any** business. |
| Business API | **Cannot** `update_business`; **cannot** create businesses or claim demo. |
| Profile | Account kind picker **disabled**. |

### Platform admin (`app_metadata.platform_admin`)

Internal flag. Exposed on `GET /api/auth/me` as `isPlatformAdmin`. Enforce on server with `isPlatformAdminUser()`; never grant via public sign-up.

---

## How roles are stored and resolved

```mermaid
flowchart LR
  subgraph signup [Sign-up / profile]
    AK[account_kind client or owner]
    UM[user_metadata.account_kind]
    PR[profiles.role]
  end
  subgraph session [Session]
    ME["GET /api/auth/me → PublicUser.role"]
  end
  subgraph api [API handlers]
    RHP[requireSessionUser]
    RO[requireOwnerRole]
    RC[requireClientRole]
    RBA[requireBusinessAccess]
  end
  AK --> UM
  AK --> PR
  PR --> ME
  UM --> ME
  ME --> UI[user-role.ts / useConsumerAccess]
  PR --> RBA
  RC --> Reviews
```

**Resolution order** (signed-in UI): `PublicUser.role` from API → else `user_metadata.account_kind` → default `client`.

**Server:** `getOrCreateUserProfile` + `requireClientRole` / `requireBusinessAccess` as appropriate.

---

## User flows

### 1. Sign up (email or Google)

1. User picks **account kind**: **client** or **owner**.
2. `POST /api/auth/sign-up` sets `user_metadata.account_kind` and `public.profiles` (`role`, `subscription_tier = free`).
3. Shell nav reflects role.

### 2. Sign in

Session via `/api/auth/*`; proxy refreshes cookies; shell routes are not edge-gated (mutations enforced in API).

### 3. Switch account kind (profile)

Client ↔ owner via `PATCH /api/auth/profile` (not for `admin`).

### 4. Owner: first listing

Create business, claim demo, edit at `/pages/[slug]` (ownership required for mutations).

### 5. Client: discover, review, subscribe

1. Browse catalog → open `/business/[slug]`.
2. Optional: follow the business (client), message, add to cart from catalogue dialog.
3. **Sign in as client** to post a review.
4. Change plan on `/pricing` or profile.

### 6. Guest → client

Sign up / sign in as **client** to unlock reviews, cart, follow, and subscription changes.

---

## UI: navigation and route guards

| Helper | `client` | `owner` | `admin` | guest |
| ------ | -------- | ------- | ------- | ----- |
| `isBrowseShellUser` | yes | yes | **no** | yes |
| `hasOwnerNavAccess` | no | yes | no | no |
| `hasSellerOverviewAccess` | no | yes | yes | no |
| `canEditCatalog` | no | yes* | yes | no |
| `canSubmitReview` | yes | no | no | no |
| `canFollowBusiness` | yes | no | no | no |
| `canAddToCart` | yes | no | no | no |
| `canSendMessage` | yes | no | no | yes |
| `canSubscribe` | yes | no | no | no |
| `hasSubscriptionProduct` | yes | yes | no | no |

\*Owner: catalog edit only on owned businesses via API.

**Seller-only paths** (`/your-page`, `/pages`, …): non-owners redirected to `/`.

**Auth-required in browse shell:** `/profile` → `/sign-in` if guest.

**Browse-shell sidebar order** (see `browseShellNavItems` in `dashboard-layout.tsx`):

| Role | Sidebar items (top → bottom) |
| ---- | ---------------------------- |
| **Guest** | Home → Cart → Following → Settings → About |
| **Client** (signed in) | Home → Cart → Following → Profile → Pricing → Settings → About |
| **Owner** (browse shell) | Home → Pages (if listings) → Overview (if applicable) → Profile → Pricing → Settings → About |

Counts on Cart / Following appear for clients and guests when the sidebar is expanded. Owners and admins do not see Cart / Following in the browse shell.

**Seller overview shell** (admin; not `isBrowseShellUser`): Home → Pages (owners) → Overview → Profile → Pricing → Settings → About.

---

## API authorization matrix (seller + consumer)

| Endpoint / action | Guest | Client | Owner | Admin |
| ----------------- | ----- | ------ | ----- | ----- |
| `GET` businesses, catalog, reviews | yes | yes | yes | yes |
| `POST` reviews | no | yes | no | no |
| `PATCH` profile `subscriptionTier` | no | yes | no | no |
| `GET /api/businesses/mine` | no | yes | yes | yes |
| `POST /api/businesses` (create) | no | no | yes | no |
| `POST .../claim` (demo) | no | no | yes | no |
| `update_business` | no | no | yes, owns | no |
| `mutate_catalog` | no | no | yes, owns | yes, any |
| `PATCH /api/auth/profile` (other fields) | no | yes | yes | yes |

**HTTP codes:** no session → **401**; wrong role → **403**.

---

## Code map

| Concern | Location |
| ------- | -------- |
| Consumer capability helpers | `src/domains/auth/user-role.ts` |
| Consumer access hook | `src/domains/auth/hooks/use-consumer-access.ts` |
| Business follow persistence (client) | `src/domains/business/hooks/use-business-follows.ts` |
| Client cart persistence (client) | `src/domains/business/hooks/use-client-cart.ts` |
| Storage key parser | `src/domains/business/catalog-item-storage-key.ts` |
| Resolve saved item keys | `src/domains/business/hooks/use-resolved-catalog-item-keys.ts` |
| Resolve followed slugs | `src/domains/business/hooks/use-resolved-followed-businesses.ts` |
| Sidebar consumer pages | `/following`, `/cart` — `consumer-*-page-client.tsx` |
| Browse shell nav (guest + client) | `src/domains/business/components/dashboard-layout.tsx` |
| Review compose gate | `src/domains/business/components/business-review-compose-gate.tsx` |
| `requireClientRole` | `src/app/api/_lib/business-access-auth.ts` |
| Reviews POST | `src/app/api/businesses/[id]/reviews/route.ts` |
| Profile subscription PATCH guard | `src/app/api/auth/profile/route.ts` |
| Public page (follow, message, cart) | `src/domains/business/components/business-public-page-content.tsx` |
| Home catalog | `src/domains/marketing/components/home-catalog-search-content.tsx`, `catalog-search-item-card.tsx`, `catalog-search-business-card.tsx` |
| Profile actions (follow / message) | `src/domains/business/components/business-profile-hero.tsx` |
| Catalogue cart CTA | `src/domains/business/components/business-catalogue-item-detail-dialog.tsx` |
| Pricing / profile subscribe | `pricing-plans-section.tsx`, `dashboard-profile-page-client.tsx`, `dashboard-sidebar-user-menu.tsx` |
| Dashboard nav | `src/domains/business/components/dashboard-layout.tsx` |

---

## Adding a new consumer action

1. Add a `can*` function in `user-role.ts` (use `user == null` for guest, not `resolveUserRoleFromPublicUser`).
2. Expose it from `useConsumerAccess()`.
3. Gate UI (hide, toast, or sign-in CTA).
4. Add a Route Handler guard if the action hits `/api/*`.
5. Update this document and the consumer table.

---

## Assignment rules (operations)

| Role | How to assign |
| ---- | ------------- |
| `client` | Default sign-up; profile switch from owner. |
| `owner` | Sign-up as owner; profile switch from client. |
| `admin` | Manual in Supabase — never public sign-up. |
| `platform_admin` | `app_metadata.platform_admin: true` in Supabase Dashboard. |

---

## Manual test checklist

- [ ] Guest: `/following` and `/cart` show sign-in CTA; sidebar shows Following / Cart (no Favorites).
- [ ] Client: follow and cart sync across business page and sidebar pages; refresh keeps localStorage lists.
- [ ] Owner: no follow/cart on public page; sidebar hides Following / Cart; overview/pages nav; tier read-only on profile.
- [ ] Seller cards on home: no Featured badge (if applicable).
- [ ] Owner POST review → 403; guest POST review → 401.

---

## Planned / out of scope

- **Billing** sync for `subscription_tier` (Stripe, etc.).
- **Server-backed** cart (replace localStorage).
- **RLS** on domain tables keyed to `auth.uid()`.
- **Team members** per business.
- **Real messaging** between guest/client and business owner.

When adding a feature, update this doc and both **UI helpers** and **Route Handler** checks.
