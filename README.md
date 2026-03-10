# Page-Builder (MyPlace) — Next.js 16

A full-stack platform for small businesses and sellers, rewritten on **Next.js 16** with the App Router. Each seller gets a public page with their main info, services, and goods; customers can view and book or order from one place.

This rewrite was guided by **Context7** for up-to-date Next.js 16 documentation (App Router, root layout, Route Handlers with async `params`).

## Tech Stack

| Layer       | Technology                 |
| ----------- | -------------------------- |
| Framework   | Next.js 16 (App Router)    |
| Frontend    | React 19, TypeScript       |
| Backend     | Next.js Route Handlers     |
| Database    | PostgreSQL, Drizzle ORM    |
| Validation  | Zod (drizzle-zod)          |
| UI          | Radix UI, Tailwind CSS     |
| Data client | TanStack Query             |

## Project Structure

```
Page-Builder/
├── src/
│   ├── app/
│   │   ├── api/                    # Route Handlers (API)
│   │   │   ├── businesses/
│   │   │   ├── services/
│   │   │   └── bookings/
│   │   ├── business/[slug]/        # Public business page
│   │   ├── dashboard/              # Dashboard layout + overview
│   │   ├── features/
│   │   ├── pricing/
│   │   ├── login/
│   │   ├── register/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── not-found.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── layout/
│   │   ├── booking/
│   │   ├── providers/
│   │   └── ui/
│   └── lib/
│       ├── api.ts                  # TanStack Query hooks
│       ├── db.ts
│       ├── storage.ts
│       └── utils.ts
├── shared/
│   └── schema.ts                   # Drizzle tables + Zod schemas
├── drizzle.config.ts
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

## Data Model

- **Businesses** — slug, name, email, password, description, category, address, phone, logo, banner.
- **Services** — businessId, name, description, duration, price, active.
- **Bookings** — businessId, serviceId, customer name/email/phone, date, time, status.

## API (Route Handlers)

Base path: `/api`.

| Resource   | Methods | Notes |
| ---------- | ------- | ----- |
| Businesses | POST, GET by id or `slug/:slug`, PUT by id | |
| Services   | POST, GET `?businessId=`, GET by id, PUT, DELETE | |
| Bookings   | POST, GET `?businessId=`, PUT `/:id/status` | |

Request/response bodies are validated with Zod via shared insert schemas. In Next.js 16, dynamic route `params` in Route Handlers are **Promises** and must be awaited.

## Running the App

**Prerequisites:** Node.js 20.9+, PostgreSQL. Set `DATABASE_URL` for the server.

```bash
cd Page-Builder-Next
npm install
```

**Development (Next.js 16 uses Turbopack by default)**

```bash
npm run dev
```

**Production**

```bash
npm run build
npm run start
```

**Database**

```bash
npm run db:push    # Push schema to DB
```

## Configuration

- **Port:** `PORT` (default 3000).
- **Database:** `DATABASE_URL` (PostgreSQL connection string).

## Routes

- `/` — Home (landing)
- `/features` — Features
- `/pricing` — Pricing
- `/dashboard` — Business dashboard (uses API; demo slug: `luxe-salon`)
- `/dashboard/*` — Dashboard sub-routes (Overview, Services, Bookings, etc.)
- `/business/[slug]` — Public business page + booking
- `/login`, `/register` — Redirect to dashboard (demo)

## License

MIT
