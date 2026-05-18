-- Persisted catalogue item order within business + category.

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

UPDATE public.services AS s
SET sort_order = sub.rn
FROM (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY business_id, COALESCE(category, '')
      ORDER BY id
    ) - 1 AS rn
  FROM public.services
) AS sub
WHERE s.id = sub.id;

UPDATE public.products AS p
SET sort_order = sub.rn
FROM (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY business_id, COALESCE(category, '')
      ORDER BY id
    ) - 1 AS rn
  FROM public.products
) AS sub
WHERE p.id = sub.id;

CREATE INDEX IF NOT EXISTS services_business_category_sort_idx
  ON public.services (business_id, category, sort_order);

CREATE INDEX IF NOT EXISTS products_business_category_sort_idx
  ON public.products (business_id, category, sort_order);
