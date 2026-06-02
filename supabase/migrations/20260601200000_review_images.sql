-- Allow attaching up to 4 images per business review and expose them publicly.

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT '{}'::text[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'reviews_image_urls_max_4_check'
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_image_urls_max_4_check
      CHECK (cardinality(image_urls) <= 4);
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('review-images', 'review-images', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'review_images_select_public'
  ) THEN
    CREATE POLICY review_images_select_public
      ON storage.objects FOR SELECT
      TO anon, authenticated
      USING (bucket_id = 'review-images');
  END IF;
END $$;
