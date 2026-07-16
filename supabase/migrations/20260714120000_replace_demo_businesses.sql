-- Replace legacy demo businesses with salon, tattoo, and craftsman showcases (BYN).

-- Remove legacy demo pages (cascade catalog + reviews).
DELETE FROM public.businesses
WHERE slug IN ('demo-cafe', 'minsk-corner-bakery', 'minsk-design-studio');

-- Upsert shared demo businesses.
INSERT INTO public.businesses (
    slug,
    name,
    email,
    password,
    description,
    category,
    address,
    phone,
    business_hours
)
VALUES
    (
        'demo-salon',
        'Demo Salon',
        'salon@example.test',
        'seed-not-for-production',
        'Hair and beauty studio for cuts, color, and styling in a relaxed neighborhood setting.',
        'Hair Salon',
        '456 Oak Ave, Minsk, Belarus',
        '+375 17 200-10-00',
        'Tue–Sat 9:00–20:00'
    ),
    (
        'demo-tattoo',
        'Minsk Ink Studio',
        'tattoo@example.test',
        'seed-not-for-production',
        'Custom tattoos and piercings with a focus on clean lines and client comfort.',
        'Tattoo & Piercing',
        'vulica Kastryčnickaja 12, Minsk, Belarus',
        '+375 17 200-10-03',
        'Wed–Sat 12:00–20:00'
    ),
    (
        'demo-craftsman',
        'Oak & Thread Workshop',
        'craftsman@example.test',
        'seed-not-for-production',
        'Handmade wood, leather, and ceramics from a local maker studio in Minsk.',
        'Handmade & Crafts',
        'vulica Frunze 8, Minsk, Belarus',
        '+375 17 200-10-04',
        'Mon–Sat 10:00–19:00'
    )
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    email = EXCLUDED.email,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    address = EXCLUDED.address,
    phone = EXCLUDED.phone,
    business_hours = EXCLUDED.business_hours,
    owner_user_id = NULL,
    page_active = TRUE;

-- Replace catalog for all three demos.
DELETE FROM public.services
WHERE business_id IN (
    SELECT id FROM public.businesses
    WHERE slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman')
);

DELETE FROM public.products
WHERE business_id IN (
    SELECT id FROM public.businesses
    WHERE slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman')
);

INSERT INTO public.services (business_id, name, description, price, currency, category, status, slug)
SELECT
    b.id,
    v.name,
    v.description,
    v.price,
    'BYN',
    v.category,
    'active'::public.catalog_item_status,
    LEFT(
        TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(v.name)), '[^a-z0-9]+', '-', 'g')),
        48
    )
FROM public.businesses b
INNER JOIN (
    VALUES
        ('demo-salon', 'Haircut', 'Cut and light styling.', 45.00, 'Hair'),
        ('demo-salon', 'Color treatment', 'Full color or partial highlights.', 150.00, 'Hair'),
        ('demo-salon', 'Blowout & styling', 'Wash, blow-dry, and finish.', 30.00, 'Hair'),
        ('demo-tattoo', 'Small tattoo', 'Simple design up to 10 cm.', 180.00, 'Tattoos'),
        ('demo-tattoo', 'Custom piece session', 'Larger custom work, one session.', 450.00, 'Tattoos'),
        ('demo-tattoo', 'Ear piercing', 'Sterile single or double lobe piercing.', 40.00, 'Piercing'),
        ('demo-craftsman', 'Beginner pottery class', 'Two-hour intro wheel throwing for small groups.', 90.00, 'Classes'),
        ('demo-craftsman', 'Custom wood engraving', 'Personalized text or motif on wood items.', 50.00, 'Custom')
) AS v(slug, name, description, price, category) ON b.slug = v.slug;

INSERT INTO public.products (business_id, name, description, price, currency, category, status, slug)
SELECT
    b.id,
    v.name,
    v.description,
    v.price,
    'BYN',
    v.category,
    'active'::public.catalog_item_status,
    LEFT(
        TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(v.name)), '[^a-z0-9]+', '-', 'g')),
        48
    )
FROM public.businesses b
INNER JOIN (
    VALUES
        ('demo-salon', 'Styling paste', 'Matte finish, travel size.', 28.00, 'Retail'),
        ('demo-salon', 'Travel shampoo', 'Sulfate-free, 100 ml.', 22.00, 'Retail'),
        ('demo-tattoo', 'Aftercare balm', 'Fragrance-free healing balm, 30 ml.', 18.00, 'Aftercare'),
        ('demo-tattoo', 'Gift card', 'Redeem toward any session.', 100.00, 'Gifts'),
        ('demo-craftsman', 'Wooden cutting board', 'Hand-finished oak board with juice groove.', 95.00, 'Wood'),
        ('demo-craftsman', 'Leather wallet', 'Vegetable-tanned leather, card slots.', 75.00, 'Leather'),
        ('demo-craftsman', 'Ceramic mug set', 'Two handmade mugs, matte glaze.', 65.00, 'Ceramics'),
        ('demo-craftsman', 'Woven basket', 'Natural fiber storage basket.', 55.00, 'Textiles')
) AS v(slug, name, description, price, category) ON b.slug = v.slug;

-- Business reviews (idempotent by fingerprint).
INSERT INTO public.reviews (business_id, rating, comment, author_name, submitter_fingerprint)
SELECT b.id, v.rating, v.comment, v.author_name, v.submitter_fingerprint
FROM public.businesses b
INNER JOIN (
    VALUES
        ('demo-salon', 5, 'Best cut I''ve had in years.', 'Sam', 'seed-fp-demo-salon-1'),
        ('demo-salon', 4, 'Great color and friendly stylists.', 'Nina', 'seed-fp-demo-salon-2'),
        ('demo-salon', 5, 'Quick blowout before an event — perfect.', 'Kate', 'seed-fp-demo-salon-3'),
        ('demo-tattoo', 5, 'Incredible line work and a spotless studio.', 'Alex', 'seed-fp-demo-tattoo-1'),
        ('demo-tattoo', 5, 'They walked me through the design step by step.', 'Marta', 'seed-fp-demo-tattoo-2'),
        ('demo-craftsman', 5, 'Beautiful gifts — the cutting board is stunning.', 'Hanna', 'seed-fp-demo-craftsman-1'),
        ('demo-craftsman', 5, 'Pottery class was relaxed and hands-on.', 'Dzmitry', 'seed-fp-demo-craftsman-2')
) AS v(slug, rating, comment, author_name, submitter_fingerprint) ON b.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM public.reviews r
    WHERE r.business_id = b.id AND r.submitter_fingerprint = v.submitter_fingerprint
);

-- Profile media and social links.
UPDATE public.businesses
SET
    logo = 'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=200&h=200&auto=format&fit=crop',
    banner = 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=2000&auto=format&fit=crop',
    instagram = 'demosalonminsk',
    telegram = 'demosalonminsk',
    social_links = jsonb_build_array(
        jsonb_build_object(
            'name',
            'Google',
            'url',
            'https://maps.google.com/?q=Demo+Salon+456+Oak+Ave+Minsk'
        )
    )
WHERE slug = 'demo-salon';

UPDATE public.businesses
SET
    logo = 'https://images.unsplash.com/photo-1590246814883-48416bd6a989?q=80&w=200&h=200&auto=format&fit=crop',
    banner = 'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?q=80&w=2000&auto=format&fit=crop',
    instagram = 'minskinkstudio',
    telegram = 'minskinkstudio',
    social_links = jsonb_build_array(
        jsonb_build_object(
            'name',
            'Google',
            'url',
            'https://maps.google.com/?q=Minsk+Ink+Studio+Kastrycnickaja+Minsk'
        )
    )
WHERE slug = 'demo-tattoo';

UPDATE public.businesses
SET
    logo = 'https://images.unsplash.com/photo-1452860606245-08befbf0d145?q=80&w=200&h=200&auto=format&fit=crop',
    banner = 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?q=80&w=2000&auto=format&fit=crop',
    instagram = 'oakandthreadminsk',
    telegram = 'oakandthreadminsk',
    social_links = jsonb_build_array(
        jsonb_build_object(
            'name',
            'Google',
            'url',
            'https://maps.google.com/?q=Oak+Thread+Workshop+Frunze+Minsk'
        )
    )
WHERE slug = 'demo-craftsman';

-- Per-item primary images.
UPDATE public.services s
SET image = v.image
FROM public.businesses b,
LATERAL (
    VALUES
        ('demo-salon', 'Haircut', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-salon', 'Color treatment', 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-salon', 'Blowout & styling', 'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-tattoo', 'Small tattoo', 'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-tattoo', 'Custom piece session', 'https://images.unsplash.com/photo-1590246814883-48416bd6a989?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-tattoo', 'Ear piercing', 'https://images.unsplash.com/photo-1609501676725-71840f7472ce?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-craftsman', 'Beginner pottery class', 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-craftsman', 'Custom wood engraving', 'https://images.unsplash.com/photo-1452860606245-08befbf0d145?q=80&w=400&h=400&auto=format&fit=crop')
) AS v(slug, name, image)
WHERE b.slug = v.slug
  AND s.business_id = b.id
  AND s.name = v.name;

UPDATE public.products p
SET image = v.image
FROM public.businesses b,
LATERAL (
    VALUES
        ('demo-salon', 'Styling paste', 'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-salon', 'Travel shampoo', 'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-tattoo', 'Aftercare balm', 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-tattoo', 'Gift card', 'https://images.unsplash.com/photo-1607083206868-4c4b24535a63?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-craftsman', 'Wooden cutting board', 'https://images.unsplash.com/photo-1610701596007-3a952b9b2dfa?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-craftsman', 'Leather wallet', 'https://images.unsplash.com/photo-1627123424574-724758594e93?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-craftsman', 'Ceramic mug set', 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=400&h=400&auto=format&fit=crop'),
        ('demo-craftsman', 'Woven basket', 'https://images.unsplash.com/photo-1586075010923-2dd457f0e0b0?q=80&w=400&h=400&auto=format&fit=crop')
) AS v(slug, name, image)
WHERE b.slug = v.slug
  AND p.business_id = b.id
  AND p.name = v.name;

-- Backfill images[] from the primary image for demo catalog items (one image each).

UPDATE public.services s
SET images = ARRAY[s.image]::text[]
FROM public.businesses b
WHERE b.id = s.business_id
  AND b.slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman')
  AND s.image IS NOT NULL
  AND btrim(s.image) <> ''
  AND (
    s.images IS NULL
    OR cardinality(s.images) = 0
    OR (cardinality(s.images) = 1 AND btrim(s.images[1]) = '')
  );

UPDATE public.products p
SET images = ARRAY[p.image]::text[]
FROM public.businesses b
WHERE b.id = p.business_id
  AND b.slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman')
  AND p.image IS NOT NULL
  AND btrim(p.image) <> ''
  AND (
    p.images IS NULL
    OR cardinality(p.images) = 0
    OR (cardinality(p.images) = 1 AND btrim(p.images[1]) = '')
  );

-- Shared preview pages: never owned.
UPDATE public.businesses
SET owner_user_id = NULL
WHERE slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman');
