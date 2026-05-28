-- Seed 100 additional demo catalog items for demo-cafe.
-- Adds 50 services + 50 products, idempotent by (business_id, name).

-- Services (duration column was dropped in 20260518140000_drop_services_duration.sql).
INSERT INTO public.services (business_id, name, description, price, category, active, image)
SELECT
  b.id,
  'Seed Service ' || lpad(gs.i::text, 3, '0') AS name,
  'Seeded service for catalog browsing and pagination.' AS description,
  (10 + (gs.i % 25))::DECIMAL(10, 2) AS price,
  CASE
    WHEN (gs.i % 5) = 0 THEN 'Consulting'
    WHEN (gs.i % 5) = 1 THEN 'Bookings'
    WHEN (gs.i % 5) = 2 THEN 'Beverages'
    WHEN (gs.i % 5) = 3 THEN 'Food'
    ELSE 'Events'
  END AS category,
  true AS active,
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop&sig=' || gs.i::text AS image
FROM public.businesses AS b
CROSS JOIN generate_series(1, 50) AS gs(i)
WHERE b.slug = 'demo-cafe'
  AND NOT EXISTS (
    SELECT 1
    FROM public.services s
    WHERE s.business_id = b.id
      AND s.name = ('Seed Service ' || lpad(gs.i::text, 3, '0'))
  );

-- Products (table was renamed from goods → products in 20260518120000_rename_goods_to_products.sql).
INSERT INTO public.products (business_id, name, description, price, category, active, image)
SELECT
  b.id,
  'Seed Product ' || lpad(gs.i::text, 3, '0') AS name,
  'Seeded product for catalog browsing and pagination.' AS description,
  (5 + (gs.i % 45))::DECIMAL(10, 2) AS price,
  CASE
    WHEN (gs.i % 5) = 0 THEN 'Coffee'
    WHEN (gs.i % 5) = 1 THEN 'Retail'
    WHEN (gs.i % 5) = 2 THEN 'Equipment'
    WHEN (gs.i % 5) = 3 THEN 'Merch'
    ELSE 'Pantry'
  END AS category,
  true AS active,
  'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop&sig=' || (100 + gs.i)::text AS image
FROM public.businesses AS b
CROSS JOIN generate_series(1, 50) AS gs(i)
WHERE b.slug = 'demo-cafe'
  AND NOT EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.business_id = b.id
      AND p.name = ('Seed Product ' || lpad(gs.i::text, 3, '0'))
  );
