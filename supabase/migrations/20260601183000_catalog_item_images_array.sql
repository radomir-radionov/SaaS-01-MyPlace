-- Support up to 6 catalog images (main + 5 additional) for services/products.
-- Keep legacy `image` for backward compatibility while migrating payloads.

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS images TEXT[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS images TEXT[] NOT NULL DEFAULT '{}'::text[];

-- Backfill images from legacy single-image field when array is empty.
UPDATE public.services
SET images = ARRAY[image]
WHERE image IS NOT NULL
  AND btrim(image) <> ''
  AND cardinality(images) = 0;

UPDATE public.products
SET images = ARRAY[image]
WHERE image IS NOT NULL
  AND btrim(image) <> ''
  AND cardinality(images) = 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'services_images_max_6_check'
  ) THEN
    ALTER TABLE public.services
      ADD CONSTRAINT services_images_max_6_check
      CHECK (cardinality(images) <= 6);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_images_max_6_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_images_max_6_check
      CHECK (cardinality(images) <= 6);
  END IF;
END $$;
