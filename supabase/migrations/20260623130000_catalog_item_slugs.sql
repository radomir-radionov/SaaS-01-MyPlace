-- Per-business URL slugs for public service/product pages (SEO).

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS slug TEXT;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS slug TEXT;

-- Backfill from name: lowercase, non-alphanumerics to hyphens.
UPDATE public.services
SET slug = LEFT(
  TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(name)), '[^a-z0-9]+', '-', 'g')),
  48
)
WHERE slug IS NULL OR TRIM(slug) = '';

UPDATE public.products
SET slug = LEFT(
  TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(name)), '[^a-z0-9]+', '-', 'g')),
  48
)
WHERE slug IS NULL OR TRIM(slug) = '';

UPDATE public.services SET slug = 'item' WHERE slug IS NULL OR TRIM(slug) = '';
UPDATE public.products SET slug = 'item' WHERE slug IS NULL OR TRIM(slug) = '';

-- Deduplicate slugs within each business (append -2, -3, …).
DO $$
DECLARE
  rec RECORD;
  candidate TEXT;
  suffix INT;
BEGIN
  FOR rec IN
    SELECT id, business_id, slug
    FROM public.services
    ORDER BY business_id, id
  LOOP
    candidate := rec.slug;
    suffix := 2;
    WHILE EXISTS (
      SELECT 1
      FROM public.services s
      WHERE s.business_id = rec.business_id
        AND s.slug = candidate
        AND s.id < rec.id
    ) LOOP
      candidate := rec.slug || '-' || suffix::TEXT;
      suffix := suffix + 1;
    END LOOP;

    IF candidate <> rec.slug THEN
      UPDATE public.services SET slug = candidate WHERE id = rec.id;
    END IF;
  END LOOP;

  FOR rec IN
    SELECT id, business_id, slug
    FROM public.products
    ORDER BY business_id, id
  LOOP
    candidate := rec.slug;
    suffix := 2;
    WHILE EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.business_id = rec.business_id
        AND p.slug = candidate
        AND p.id < rec.id
    ) LOOP
      candidate := rec.slug || '-' || suffix::TEXT;
      suffix := suffix + 1;
    END LOOP;

    IF candidate <> rec.slug THEN
      UPDATE public.products SET slug = candidate WHERE id = rec.id;
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.services
  ALTER COLUMN slug SET NOT NULL;

ALTER TABLE public.products
  ALTER COLUMN slug SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS services_business_slug_key
  ON public.services (business_id, slug);

CREATE UNIQUE INDEX IF NOT EXISTS products_business_slug_key
  ON public.products (business_id, slug);
