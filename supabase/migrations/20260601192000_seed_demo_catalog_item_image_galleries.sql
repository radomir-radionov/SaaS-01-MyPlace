-- Seed gallery images (up to 6) for demo catalog items.
-- Applies to services/products owned by demo businesses (`slug LIKE 'demo-%'`).

WITH gallery AS (
  SELECT ARRAY[
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1442512595331-e89e73853f31?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1498804103079-a6351b050096?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?q=80&w=1200&auto=format&fit=crop'
  ]::text[] AS base_images
),
demo_businesses AS (
  SELECT id
  FROM public.businesses
  WHERE slug LIKE 'demo-%'
),
service_media AS (
  SELECT
    s.id,
    ARRAY[
      COALESCE(NULLIF(btrim(s.image), ''), (SELECT base_images[1] FROM gallery)),
      (SELECT base_images[2] FROM gallery),
      (SELECT base_images[3] FROM gallery),
      (SELECT base_images[4] FROM gallery),
      (SELECT base_images[5] FROM gallery),
      (SELECT base_images[6] FROM gallery)
    ]::text[] AS images
  FROM public.services s
  JOIN demo_businesses db ON db.id = s.business_id
)
UPDATE public.services s
SET
  images = sm.images,
  image = sm.images[1]
FROM service_media sm
WHERE sm.id = s.id;

WITH gallery AS (
  SELECT ARRAY[
    'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1200&auto=format&fit=crop'
  ]::text[] AS base_images
),
demo_businesses AS (
  SELECT id
  FROM public.businesses
  WHERE slug LIKE 'demo-%'
),
product_media AS (
  SELECT
    p.id,
    ARRAY[
      COALESCE(NULLIF(btrim(p.image), ''), (SELECT base_images[1] FROM gallery)),
      (SELECT base_images[2] FROM gallery),
      (SELECT base_images[3] FROM gallery),
      (SELECT base_images[4] FROM gallery),
      (SELECT base_images[5] FROM gallery),
      (SELECT base_images[6] FROM gallery)
    ]::text[] AS images
  FROM public.products p
  JOIN demo_businesses db ON db.id = p.business_id
)
UPDATE public.products p
SET
  images = pm.images,
  image = pm.images[1]
FROM product_media pm
WHERE pm.id = p.id;
