# Owner subscription

**Seller** accounts (`profiles.role = owner`). **Two tiers: Free and Pro.**

---

## Today

| What | Status |
| --- | --- |
| Tiers in DB | `free`, `pro` (+ legacy `pro_plus` — drop later) |
| Who can change plan | ❌ Nobody yet (`canSubscribe` off) |
| Billing (Stripe) | ❌ Not connected |
| Tier gates features? | ❌ **No** — limits below are **target spec**, not enforced yet |

**Legend:** `+` included · `−` not included · `~` limited

| Feature | Free | Pro |
| --- | :---: | :---: |
| **Price** | $0 | $10 / mo *(target)* |
| **Business pages** | 1 | 3 |
| **Services** | ~3 max | 100+ |
| **Products** | ~10 max | 100+ |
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
| Services | **3** | **100+** |
| Products | **10** | **100+** |
| Follow others | Yes | Yes |
| Overview | No | Yes |
| Support | Standard | Priority |
| Notifications | Yes | Yes |

Everything else in the seller toolkit (public page, catalog, messages, reviews) is available on **both** tiers within the limits above.

---

## UX today

- Sidebar shows plan label — read-only
- `/pricing` — owners can open it; no checkout yet
- Overview and item/page caps are **not enforced** in code yet

---

## Build order

1. Enforce **page count** (1 vs 3) on `POST /api/businesses`.
2. Enforce **service count** (3 vs 100+) and **product count** (10 vs 100+) on create.
3. Hide **Overview** nav + route for Free owners.
4. **Stripe** + `canSubscribeOwner()` + tier on profile.

---

## Key files

- `src/shared/messages/en/pricing.json`
- `src/domains/auth/user-role.ts`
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
