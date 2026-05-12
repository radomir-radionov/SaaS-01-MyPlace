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

-- Dev seed (safe to remove in production migrations if you prefer `supabase/seed.sql` only)
INSERT INTO public.businesses (slug, name, email, password, description, category, address, phone, business_hours)
VALUES
    (
        'demo-cafe',
        'Demo Cafe',
        'cafe@example.test',
        'seed-not-for-production',
        'Neighborhood cafe for local listings and reviews.',
        'Food',
        '123 Main St',
        '+1 555-0100',
        'Mon–Fri 7:00–18:00'
    ),
    (
        'demo-salon',
        'Demo Salon',
        'salon@example.test',
        'seed-not-for-production',
        'Hair and beauty for dashboard and catalog checks.',
        'Beauty',
        '456 Oak Ave',
        '+1 555-0200',
        'Tue–Sat 9:00–20:00'
    );

INSERT INTO public.services (business_id, name, description, duration, price, category, active)
VALUES
    (1, 'Espresso drink', 'Your choice of milk.', 10, 4.50, 'Beverages', true),
    (1, 'Lunch combo', 'Soup, sandwich, and drink.', 30, 14.00, 'Food', true),
    (2, 'Haircut', 'Cut and light styling.', 45, 35.00, 'Hair', true),
    (2, 'Color treatment', 'Full color or partial highlights.', 120, 85.00, 'Hair', true);

INSERT INTO public.goods (business_id, name, description, price, category, active)
VALUES
    (1, 'House blend beans', '500g bag, medium roast.', 14.99, 'Retail', true),
    (2, 'Styling paste', 'Matte finish, travel size.', 18.00, 'Retail', true);

INSERT INTO public.reviews (business_id, rating, comment, author_name, submitter_fingerprint)
VALUES
    (1, 5, 'Great coffee and friendly staff.', 'Alex', 'seed-fp-demo-1'),
    (1, 4, 'Busy at lunch but worth the wait.', 'Jordan', 'seed-fp-demo-2'),
    (2, 5, 'Best cut I''ve had in years.', 'Sam', 'seed-fp-demo-3');
