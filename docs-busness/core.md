# MyPlace — Core Business Document

SMB SaaS

> Single source of truth: product definition, strategy, and roadmap.

---

## Main idea

**MyPlace helps a small business get a professional page online in 5 minutes — one link they can share anywhere.**

No website builder, no design decisions: **the same simple layout for everyone**, filled with their name, photo, address, services, and products. Sign up, add content, share `myplace.com/business/your-name` on Instagram, WhatsApp, or a bio link — done.

**For sellers, that is the product:** a fast **digital storefront page** with SEO, not a complex site or shop setup.

**For buyers (secondary):** those pages also show up in a **local catalog** so people can search, read reviews, follow businesses, and contact them. Messaging exists so clients can ask questions and arrange details — it supports the page, it is not the whole story.

MVP is **free** (voluntary donations only). Paid subscriptions are not in scope.

**One line:** _Get your business page live in five minutes — one link, your catalog, ready to share._

---

## What is MyPlace?

**Think of it like this:** a small business gets **one link** (like Linktree) that shows **who they are + what they sell** (services and products). Customers can also **search and discover** those businesses in one place (like a local marketplace).

**Two sides of the same app:**

|             | Who                                          | What they do                                                                                                                                            |
| ----------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sellers** | Hairdresser, tutor, nail tech, cleaner, etc. | Create a page with name, photo, address, hours, services, products. Share the link on Instagram, WhatsApp, etc. Manage listings from a dashboard.       |
| **Buyers**  | People looking for local services/products   | Search the marketplace, open a seller’s page, read reviews, follow favorites, add to cart, **chat with the seller** to agree time, details, and orders. |

**Real example:** Maria runs a nail salon. She signs up, fills in her page in 5 minutes, lists “Gel manicure — €30”. She shares `myplace.com/business/maria-nails`. A client finds her, adds a service to cart, opens **chat**, and they agree date, time, and payment there.

**What it is NOT:** a drag-and-drop website builder. Everyone gets the **same simple layout** — just their content plugged in. **No built-in booking calendar** — coordination happens in chat.

**What works now:** seller pages, marketplace search, reviews, follow, cart, **messages/chat**, voluntary donations.  
**Coming later (optional):** server-backed orders, chat notifications. **Not planned for MVP:** paid subscriptions / Stripe.

**One line:** MyPlace helps local small businesses **get a shareable page online fast**; customers can find that page in search or the catalog and reach out from there.

---

## Dev note

Use the Supabase CLI with a project DB URL from your password manager or `.env` — **never commit credentials** to this file. Example: `supabase db push --db-url "$DATABASE_URL" --yes`

---

## Product positioning

**Value proposition:**

- Create your page in 5 minutes
- Show products and services
- Get an SEO page automatically
- **Chat with buyers** — agree time, details, and orders in messages (no booking calendar)

**Positioning line:** “your business page in 5 minutes” / “digital storefront page for small business”

**Comparable products:** Linktree + a simple service/product list + local discovery — not a full website builder or Shopify.

Closest references: Linktree, simple storefront tools, local marketplaces — but narrower and chat-first for closing deals.

---

## Core value (what matters most)

**Unified storefront page for service businesses — live in minutes, shareable everywhere.**

Owners want a **link and a credible page in ~5 minutes**, not a project. Catalog, reviews, search, and messages support that page; they are not a separate product concept.

---

## Strategic notes

### Focus on outcomes, not tools

Users want:

- Clients
- Orders
- A link they can share
- **A simple way to talk** (chat) instead of a booking wizard

Start with **opinionated templates, fixed sections, configurable blocks** — fast setup, minimal decisions.

### Vertical focus (niche-first)

Successful SMB SaaS wins through one niche first, then generalizes.

| Approach                    | Risk                                                          |
| --------------------------- | ------------------------------------------------------------- |
| “For any small business”    | Conflicting requirements, bloated UX, weak marketing          |
| “For barbershops” (example) | Clear fields, chat to confirm slot, templates, strong message |

**Examples of niche-first winners:** Shopify (ecommerce), Toast (restaurants), Linktree (link-in-bio).

**Practical model for MyPlace:**

- **Core platform:** users, stores, products, **messaging**, localization, SEO pages
- **Vertical presets:** Beauty template, Tutor template, Auto service template

Pick one vertical where: businesses are under-digitized, competitors are weak, SEO + simple storefront + **chat** is enough to close.

### SEO as hidden superpower

Public seller pages are a major asset if you invest in:

- SSR, structured data, sitemap, location pages, Open Graph, clean URLs
- Example paths: `/frankfurt/barber/alex-cut`, `/moscow/cakes/sweet-home`
- This creates marketplace dynamics and organic traffic

### Architecture (current — mature for MVP)

- REST `/api/*` → domain `server/` → Supabase
- Zod validation at API boundary
- TanStack Query on client
- UI never talks to DB directly
- Locales: `/en`, `/ru`

### Future bottlenecks to plan for

| Area          | Notes                                                           |
| ------------- | --------------------------------------------------------------- |
| Multi-tenancy | RLS, permissions, media ownership                               |
| Messaging     | Notifications, read state, spam/abuse, order context in threads |

### High-potential bets

- AI-assisted storefront generation (auto-fill from document → services/products populate)
- AI helps buyer find matching services
- WhatsApp / Telegram integrations
- Local SEO automation
- Analytics, CRM-lite, repeat customers, reviews / reputation

**SMB mantra:** less setup, more clients.

---

## Feature ideas (backlog)

- Dashboard for owners and clients
- AI: buyer finds suitable services; upload document → auto-fill catalog
- Translate text on maps (now uses default)
- Define when / how rating is set
- Followers (see prototype: https://aistudio.google.com/apps/e766f85d-507d-493b-893d-f25a3d0b8d1e)

---

## Key files in the repo

| File                                                               | Role                                     |
| ------------------------------------------------------------------ | ---------------------------------------- |
| `docs/core.md`                                                     | **This file** — core business + strategy |
| `README.md`                                                        | Technical product definition, setup, API |
| `src/shared/messages/en/about.json`                                | User-facing mission copy                 |
| `src/shared/messages/en/features.json`                             | Marketing features (some aspirational)   |
| `src/domains/business/components/business-public-page-content.tsx` | Core product experience in code          |
| `docs/README.md`                                                   | Architecture and feature docs index      |
| `.cursor/rules/architecture.mdc`                                   | Layer separation and domain rules        |

---

## Roadmap priorities

### Now (MVP complete enough to validate)

- [x] Public seller page (`/business/[slug]`)
- [x] Services + products catalog
- [x] Owner dashboard (`/pages`)
- [x] Reviews, follow, cart, messages
- [x] Home catalog search

### Next

- [ ] Server-backed cart / orders (replace remaining local-only gaps if any)
- [ ] Pick **one vertical** and tailor onboarding + templates
- [ ] Chat notifications (email / push)

### Later

- [ ] AI storefront generation
- [ ] Vertical presets (beauty, tutor, auto, etc.)
- [ ] Paid plans only if product needs them (billing code archived under `src/_archive/subscriptions/`)
