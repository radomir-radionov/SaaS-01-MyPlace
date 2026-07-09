# Archived subscription / billing code

Archived **2026-07** when subscription logic was removed from the live app.

This folder is **not imported** by production code. To revive:

1. Move modules back under `src/domains/billing`, `src/domains/marketing/components/pricing-*`, etc.
2. Restore `src/app/api/billing/*` routes and `src/app/[locale]/(shell)/pricing/page.tsx`.
3. Re-wire owner limits, `PublicUser.subscriptionTier`, and dashboard upgrade CTAs.

DB columns (`subscription_tier`, `bepaid_*`) may still exist in Postgres but are ignored by the app.
