-- Public buckets serve known object URLs without requiring a storage.objects
-- SELECT policy. Dropping these policies prevents clients from listing every
-- object in the bucket through the Storage API.

DROP POLICY IF EXISTS "avatars_select_public"
  ON storage.objects;

DROP POLICY IF EXISTS business_portfolio_images_select_public
  ON storage.objects;

DROP POLICY IF EXISTS conversation_images_select_public
  ON storage.objects;

DROP POLICY IF EXISTS review_images_select_public
  ON storage.objects;
