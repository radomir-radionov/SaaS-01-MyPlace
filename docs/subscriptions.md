# Client subscription

**Buyer** accounts (`profiles.role = client`).

**Policy now:** all client features are **free**. No subscription UI, no `/pricing` for signed-in clients. DB column `subscription_tier` stays for a possible future — unused in product.

---

## Features (all free)

| Feature | Status |
| --- | --- |
| Browse catalog & business pages | ✅ |
| Follow, cart, reviews, messages | ✅ |
| Sync cart & follow across devices | 🔜 to build |
| AI match, order history, collections, etc. | 🔜 to build — still free when shipped |

---

## Removed from client UX (for now)

- Pricing link in sidebar / about footer (client about page)
- `/pricing` — redirects signed-in clients to home
- Upgrade / change plan controls
- `canSubscribe()` — owners only (manual tier change on `/pricing`; no Stripe yet)

Owners, guests, and admins can still open `/pricing` (seller-oriented page). See [Owner subscription](./subscriptions-owner.md).

---

## Re-enable later

1. Define paid client tier and gates (if any).
2. Stripe + webhook → `subscription_tier`.
3. Restore `canSubscribe` for clients and pricing nav/page access.
