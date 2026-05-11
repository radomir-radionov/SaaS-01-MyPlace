-- Matches prior app schema (businesses, services, goods, reviews).
-- Apply with Supabase CLI: `supabase db push` (linked project) or `supabase migration up` (local).

CREATE TABLE IF NOT EXISTS public.businesses (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    password TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    business_hours TEXT,
    logo TEXT,
    banner TEXT,
    instagram TEXT,
    telegram TEXT,
    social_links JSONB
);

CREATE UNIQUE INDEX IF NOT EXISTS businesses_slug_key ON public.businesses (slug);
CREATE UNIQUE INDEX IF NOT EXISTS businesses_email_key ON public.businesses (email);

CREATE TABLE IF NOT EXISTS public.services (
    id SERIAL PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE ON UPDATE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    duration INTEGER NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    category TEXT,
    image TEXT,
    active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.goods (
    id SERIAL PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE ON UPDATE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    category TEXT,
    image TEXT,
    active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.reviews (
    id SERIAL PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE ON UPDATE CASCADE,
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    author_name TEXT,
    submitter_fingerprint TEXT NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
