-- Idempotent repair: ensure shared demo catalog rows have primary images.
-- Safe to run after a partial apply of 20260714120000_replace_demo_businesses.sql.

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
  AND s.name = v.name
  AND (s.image IS NULL OR btrim(s.image) = '');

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
  AND p.name = v.name
  AND (p.image IS NULL OR btrim(p.image) = '');

-- Backfill images[] when empty so detail galleries render.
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
