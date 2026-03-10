## Architecture Overview

This app follows a **feature‑oriented architecture** on top of the Next.js App Router. Routes live in `app/`, domain logic and UI are grouped by feature under `features/`, and reusable primitives live in `shared/`.

At a high level:

- **`app/`**: Routing, layouts, and top‑level composition
- **`features/`**: Business/domain features (bookings, dashboard, marketing, etc.)
- **`shared/`**: Cross‑feature building blocks (UI, providers, low‑level utilities)
- **`shared/` (root alias)**: Database schema and shared types (`@shared/*`)

### Directory Structure

```txt
src/
  app/
    layout.tsx                # Root layout, fonts, global providers
    page.tsx                  # Marketing home
    features/                 # /features marketing route
    pricing/                  # /pricing route
    dashboard/                # Dashboard routes + layout
    business/[slug]/          # Public business page
    api/                      # Route Handlers (backend)

  features/                   # Feature‑oriented modules (by domain)
    marketing/
      ui/
        navbar.tsx            # Top navigation for marketing/public pages
    layout/
      ui/
        navbar.tsx            # Global navbar re‑export used by layouts
    dashboard/
      ui/
        dashboard-layout.tsx  # Authenticated dashboard shell + nav
    booking/
      ui/
        booking-modal.tsx     # Booking flow modal
    # Example future features (pattern only)
    services/
      ui/
        services-table.tsx    # Manage business services
    customers/
      ui/
        customers-table.tsx   # Manage customers

  shared/                     # Cross‑feature building blocks
    ui/                       # Generic UI primitives (no domain logic)
      button.tsx
      card.tsx
      dialog.tsx
      input.tsx
      textarea.tsx
      label.tsx
      badge.tsx
      accordion.tsx
      sheet.tsx
      calendar.tsx
      sonner.tsx
    providers/
      query-provider.tsx      # React Query provider
    # Example future shared modules
    hooks/
      use-debounce.ts         # Reusable hooks (no app logic)
    icons/
      index.tsx               # Centralized icon exports

lib/
  api.ts                      # Data‑fetching hooks (TanStack Query)
  db.ts                       # Drizzle client
  storage.ts
  utils.ts

shared/
  schema.ts                   # Drizzle tables + Zod schemas (`@shared/schema`)
```

### Responsibilities

- **`app/`**
  - Defines URL structure, layouts, and page boundaries.
  - Uses **server components by default**; client components are imported from `features/*` or `shared/*` when interactivity is needed.
  - Example: `src/app/dashboard/layout.tsx` simply composes the `DashboardLayout` feature component.

- **`features/*`**
  - Owns **domain‑specific UI and glue logic**.
  - Example: `features/booking/ui/booking-modal.tsx` handles the multi‑step booking flow using `useCreateBooking` from `lib/api.ts`.
  - Example: `features/dashboard/ui/dashboard-layout.tsx` renders the authenticated dashboard shell and navigation.
  - Example (marketing feature module):
    - `features/marketing/ui/*` – presentational components for public pages (`Navbar`, hero, pricing, footer, etc.).
    - `features/marketing/hooks/*` – marketing‑specific hooks (e.g. CTA logic, scroll/animation triggers).
    - `features/marketing/content/*` – static copy and configuration (feature lists, pricing plans, testimonials).
    - `features/marketing/analytics/*` – tracking and analytics helpers for marketing events only.

- **`shared/*`**
  - Contains **reusable primitives** that are:
    - Presentation‑focused
    - Free of business rules and domain knowledge
  - Examples: `Button`, `Card`, `Dialog`, `Calendar`, `Toaster`, `QueryProvider`.

### Routing & Data Flow

- **Routing**
  - All URLs are defined under `src/app` using the App Router.
  - Nested routes (e.g. `/dashboard`) have their own `layout.tsx` files that wrap pages with the appropriate feature layout.

- **Data**
  - API endpoints are implemented with **Route Handlers** under `src/app/api`.
  - Frontend data access is centralized in `src/lib/api.ts` using **TanStack Query** hooks:
    - `useBusinessBySlug`
    - `useServicesByBusinessId`
    - `useBookingsByBusinessId`
    - `useCreateBooking`
  - Database schema and DTO types live in `shared/schema.ts` and are imported via the `@shared/*` alias.

### Conventions

- **Organize by feature, not by type**
  - Prefer `features/booking/ui/BookingWidget.tsx` over scattering `components/booking/`, `hooks/booking/`, etc.

- **Keep business logic out of `shared/`**
  - `shared/ui` components must not import app‑specific hooks or schemas.
  - Domain rules and flows live under `features/*` or `lib/`.

- **TypeScript**
  - Use **strict types** and domain models from `shared/schema.ts`.
  - Prefer `type` aliases and discriminated unions for state (e.g. async status, booking status).

- **Providers**
  - Global providers that apply to the whole app (e.g. React Query) live in `shared/providers` and are wired in `app/layout.tsx`.

### How to Add a New Feature

1. **Create a feature module**
   - Add a new folder under `src/features/<feature-name>/` (e.g. `src/features/services/`).
   - Place UI in `features/<feature-name>/ui/`.
2. **Expose an entry component**
   - Export a focused component (e.g. `ServicesTable`, `ServiceForm`) from the feature and import it into the relevant route in `app/`.
3. **Extend data layer if needed**
   - Add new route handlers under `src/app/api/...` and corresponding hooks in `src/lib/api.ts`.
4. **Reuse shared primitives**
   - Build UI using `shared/ui/*` and, if necessary, new primitives that are generic enough to live under `shared/`.

