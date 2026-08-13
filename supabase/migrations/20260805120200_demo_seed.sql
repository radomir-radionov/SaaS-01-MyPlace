-- Squashed demo catalog seed (final state).
-- Shared preview pages: demo-salon, demo-tattoo, demo-craftsman (BYN).
-- Generated: 2026-08-05

-- Upsert shared demo businesses.
INSERT INTO public.businesses (
  slug,
  name,
  email,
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
    'Hair and beauty studio for cuts, color, and styling in a relaxed neighborhood setting.',
    'Beauty',
    '456 Oak Ave, Minsk, Belarus',
    '+375 17 200-10-00',
    'Tue–Sat 9:00–20:00'
  ),
  (
    'demo-tattoo',
    'Minsk Ink Studio',
    'tattoo@example.test',
    'Custom tattoos and piercings with a focus on clean lines and client comfort.',
    'Beauty',
    'vulica Kastryčnickaja 12, Minsk, Belarus',
    '+375 17 200-10-03',
    'Wed–Sat 12:00–20:00'
  ),
  (
    'demo-craftsman',
    'Oak & Thread Workshop',
    'craftsman@example.test',
    'Handmade wood, leather, and ceramics from a local maker studio in Minsk.',
    'Handmade',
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

INSERT INTO public.services (
  business_id, name, description, price, compare_at_price, currency, category, status, slug, image, images
)
SELECT
  b.id,
  v.name,
  v.description,
  v.price,
  v.compare_at_price,
  'BYN',
  v.category,
  'active'::public.catalog_item_status,
  LEFT(
    TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(v.name)), '[^a-z0-9]+', '-', 'g')),
    48
  ),
  v.image,
  ARRAY[v.image]::text[]
FROM public.businesses b
INNER JOIN (
  VALUES
    ('demo-salon', 'Haircut', 'Cut and light styling.', 45.00, NULL::numeric, 'Hair',
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-salon', 'Color treatment', 'Full color or partial highlights.', 120.00, 150.00, 'Hair',
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-salon', 'Blowout & styling', 'Wash, blow-dry, and finish.', 30.00, NULL, 'Hair',
      'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-tattoo', 'Small tattoo', 'Simple design up to 10 cm.', 180.00, NULL, 'Tattoos',
      'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-tattoo', 'Custom piece session', 'Larger custom work, one session.', 450.00, NULL, 'Tattoos',
      'https://images.unsplash.com/photo-1590246814883-48416bd6a989?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-tattoo', 'Ear piercing', 'Sterile single or double lobe piercing.', 40.00, NULL, 'Piercing',
      'https://images.unsplash.com/photo-1609501676725-71840f7472ce?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-craftsman', 'Beginner pottery class', 'Two-hour intro wheel throwing for small groups.', 90.00, NULL, 'Classes',
      'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-craftsman', 'Custom wood engraving', 'Personalized text or motif on wood items.', 50.00, NULL, 'Custom',
      'https://images.unsplash.com/photo-1452860606245-08befbf0d145?q=80&w=400&h=400&auto=format&fit=crop')
) AS v(slug, name, description, price, compare_at_price, category, image) ON b.slug = v.slug;

INSERT INTO public.products (
  business_id, name, description, price, compare_at_price, currency, category, status, slug, image, images
)
SELECT
  b.id,
  v.name,
  v.description,
  v.price,
  v.compare_at_price,
  'BYN',
  v.category,
  'active'::public.catalog_item_status,
  LEFT(
    TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(v.name)), '[^a-z0-9]+', '-', 'g')),
    48
  ),
  v.image,
  ARRAY[v.image]::text[]
FROM public.businesses b
INNER JOIN (
  VALUES
    ('demo-salon', 'Styling paste', 'Matte finish, travel size.', 28.00, NULL::numeric, 'Retail',
      'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-salon', 'Travel shampoo', 'Sulfate-free, 100 ml.', 16.00, 22.00, 'Retail',
      'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-tattoo', 'Aftercare balm', 'Fragrance-free healing balm, 30 ml.', 18.00, NULL, 'Aftercare',
      'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-tattoo', 'Gift card', 'Redeem toward any session.', 100.00, NULL, 'Gifts',
      'https://images.unsplash.com/photo-1607083206868-4c4b24535a63?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-craftsman', 'Wooden cutting board', 'Hand-finished oak board with juice groove.', 95.00, NULL, 'Wood',
      'https://images.unsplash.com/photo-1610701596007-3a952b9b2dfa?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-craftsman', 'Leather wallet', 'Vegetable-tanned leather, card slots.', 75.00, NULL, 'Leather',
      'https://images.unsplash.com/photo-1627123424574-724758594e93?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-craftsman', 'Ceramic mug set', 'Two handmade mugs, matte glaze.', 65.00, NULL, 'Ceramics',
      'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=400&h=400&auto=format&fit=crop'),
    ('demo-craftsman', 'Woven basket', 'Natural fiber storage basket.', 55.00, NULL, 'Textiles',
      'https://images.unsplash.com/photo-1586075010923-2dd457f0e0b0?q=80&w=400&h=400&auto=format&fit=crop')
) AS v(slug, name, description, price, compare_at_price, category, image) ON b.slug = v.slug;

-- Profile media and social links.
UPDATE public.businesses
SET
  logo = 'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=200&h=200&auto=format&fit=crop',
  banner = 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=2000&auto=format&fit=crop',
  instagram = 'demosalonminsk',
  telegram = 'demosalonminsk',
  social_links = jsonb_build_array(
    jsonb_build_object(
      'name', 'Google',
      'url', 'https://maps.google.com/?q=Demo+Salon+456+Oak+Ave+Minsk'
    )
  ) || (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'name', 'portfolio-image:' || (t.ord - 1),
          'url', t.url
        )
        ORDER BY t.ord
      ),
      '[]'::jsonb
    )
    FROM unnest(
      ARRAY[
        'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1633681926022-84c23e8cb04d?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1521590832167-19bcbf4a41f2?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1527796830451-896841dca211?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1605497788044-598018e1e726?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1516975080664-ed2fc6c32956?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1503950228165-030896000785?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1620335254520-574bf221039e?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1560867253-15adbd9f4cf9?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1585747860715-e8f7ef88a47a?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1610994063735-f929797ba074?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1634449571010-14989ede4c48?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1595475669458-9599b2a87082?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=400&h=400&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=400&h=400&auto=format&fit=crop'
      ]
    ) WITH ORDINALITY AS t(url, ord)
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
      'name', 'Google',
      'url', 'https://maps.google.com/?q=Minsk+Ink+Studio+Kastrycnickaja+Minsk'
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
      'name', 'Google',
      'url', 'https://maps.google.com/?q=Oak+Thread+Workshop+Frunze+Minsk'
    )
  )
WHERE slug = 'demo-craftsman';

-- Shared preview pages: never owned.
UPDATE public.businesses
SET owner_user_id = NULL
WHERE slug IN ('demo-salon', 'demo-tattoo', 'demo-craftsman');
