# Owner subscription

**Seller** accounts (`profiles.role = owner`). **Two tiers: Free and Pro.**

---

## Today

| What | Status |
| --- | --- |
| Tiers in DB | `free`, `pro` (+ legacy `pro_plus` — drop later) |
| Who can change plan | ✅ Owners via `/pricing` (manual tier on profile — no Stripe yet) |
| Billing (Stripe) | ❌ Not connected |
| Tier gates features? | ✅ **Partial** — page/service/product caps + Overview nav enforced |

**Legend:** `+` included · `−` not included · `~` limited

| Feature | Free | Pro |
| --- | :---: | :---: |
| **Price** | $0 | $10 / mo *(target)* |
| **Business pages** | 1 | 3 |
| **Catalog categories** | ~3 max | 20 |
| **Services** | ~6 max | 100+ |
| **Products** | ~6 max | 100+ |
| **Overview dashboard** (`/overview`) | − | + |
| **Follow other businesses** | + | + |
| **Notifications** (email / in-app) | + | + |
| **Support** | Standard | Priority |
| Public page & shareable link | + | + |
| List services & products | + | + |
| Edit business profile | + | + |
| Messages — reply to clients | + | + |
| Reviews on your page | + | + |
| Pages editor (`/pages`) | + | + |

---

## Limits (summary)

| | **Free** | **Pro** |
| --- | --- | --- |
| Pages | **1** | **3** |
| Catalog categories | **3** | **20** |
| Services | **6** | **100+** |
| Products | **6** | **100+** |
| Follow others | Yes | Yes |
| Overview | No | Yes |
| Support | Standard | Priority |
| Notifications | Yes | Yes |

Everything else in the seller toolkit (public page, catalog, messages, reviews) is available on **both** tiers within the limits above.

Limits are **per owner account** (totals across all businesses). Existing items over the cap are grandfathered; new creates are blocked at the API and in the dashboard UI.

---

## UX today

- Sidebar shows plan label — read-only
- `/pricing` — owners can open it; manual plan change (no checkout)
- **Overview** hidden from nav for Free owners; `/overview` redirects to `/pricing`
- **Page / service / product caps** enforced on create (API + dashboard UI)
- `GET /api/businesses/mine` returns `subscription` summary for owners

---

## Build order

1. ~~Enforce **page count** (1 vs 3) on `POST /api/businesses`.~~ ✅
2. ~~Enforce **service/product counts** on create.~~ ✅
3. ~~Hide **Overview** nav + route for Free owners.~~ ✅
4. **Stripe** + checkout + webhook tier sync.

---

## Key files

- `src/domains/auth/owner-subscription-limits.ts` — limit constants + summary type
- `src/domains/auth/server/owner-subscription.ts` — usage + checks
- `src/app/api/_lib/owner-subscription-guards.ts` — Route Handler guards
- `src/shared/messages/en/pricing.json`
- `src/domains/auth/user-role.ts` — `canAccessOwnerOverview`, `canSubscribe`
- `src/domains/business/components/dashboard-layout.tsx` — Overview nav
- `src/app/api/businesses/route.ts` — create business
- `src/app/api/services/route.ts`, `products/route.ts` — catalog create

---

## Decide later

1. **14-day Pro trial** — Stripe or manual?
2. Same `subscription_tier` when user switches client ↔ owner?

---

## Related

- [Client subscription](./subscriptions.md) — buyers; all free
