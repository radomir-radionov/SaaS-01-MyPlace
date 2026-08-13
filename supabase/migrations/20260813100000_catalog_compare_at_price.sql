-- Optional original/was price on catalog items (sale display).
-- Current selling price stays in `price`; sale is active when compare_at_price > price.

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS compare_at_price NUMERIC(10, 2);

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS compare_at_price NUMERIC(10, 2);

ALTER TABLE public.services
  DROP CONSTRAINT IF EXISTS services_compare_at_price_gt_price;
ALTER TABLE public.services
  ADD CONSTRAINT services_compare_at_price_gt_price
  CHECK (compare_at_price IS NULL OR compare_at_price > price);

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_compare_at_price_gt_price;
ALTER TABLE public.products
  ADD CONSTRAINT products_compare_at_price_gt_price
  CHECK (compare_at_price IS NULL OR compare_at_price > price);

COMMENT ON COLUMN public.services.compare_at_price IS
  'Original/was price when the item is on sale. Null when not on sale. Must be greater than price.';
COMMENT ON COLUMN public.products.compare_at_price IS
  'Original/was price when the item is on sale. Null when not on sale. Must be greater than price.';

-- Demo salon examples (in-memory demo mirrors these amounts).
UPDATE public.services AS s
SET
  price = 120.00,
  compare_at_price = 150.00
FROM public.businesses AS b
WHERE s.business_id = b.id
  AND b.slug = 'demo-salon'
  AND s.name = 'Color treatment';

UPDATE public.products AS p
SET
  price = 16.00,
  compare_at_price = 22.00
FROM public.businesses AS b
WHERE p.business_id = b.id
  AND b.slug = 'demo-salon'
  AND p.name = 'Travel shampoo';
