-- Remove reviews feature (table, catalog denormalized ratings, storage bucket).

DROP TABLE IF EXISTS public.reviews CASCADE;

ALTER TABLE public.services
  DROP COLUMN IF EXISTS average_rating,
  DROP COLUMN IF EXISTS review_count;

ALTER TABLE public.products
  DROP COLUMN IF EXISTS average_rating,
  DROP COLUMN IF EXISTS review_count;

DROP POLICY IF EXISTS review_images_select_public ON storage.objects;

-- Hosted Supabase blocks direct DELETE on storage.objects (Storage API only).
-- Soft-retire the bucket; drop it when empty. Leftover objects: empty via Dashboard/API.
UPDATE storage.buckets
SET public = false
WHERE id = 'review-images';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'review-images')
     AND NOT EXISTS (
       SELECT 1 FROM storage.objects WHERE bucket_id = 'review-images' LIMIT 1
     )
  THEN
    DELETE FROM storage.buckets WHERE id = 'review-images';
  ELSIF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'review-images') THEN
    RAISE NOTICE 'review-images bucket retained (still has objects); empty via Storage API then drop';
  END IF;
EXCEPTION
  WHEN undefined_table THEN
    NULL;
END $$;
