-- Remove consumer saved-state and in-app chat (owner-only MVP; contact via external links).

DROP TABLE IF EXISTS public.conversation_messages CASCADE;
DROP TABLE IF EXISTS public.business_conversations CASCADE;

DROP TABLE IF EXISTS public.user_consumer_favorites CASCADE;
DROP TABLE IF EXISTS public.user_consumer_requests CASCADE;
DROP TABLE IF EXISTS public.user_consumer_active_request CASCADE;
DROP TABLE IF EXISTS public.user_consumer_follows CASCADE;
DROP TABLE IF EXISTS public.business_follows CASCADE;

-- Existing client profiles become owners; enum value `client` remains for future use.
UPDATE public.profiles SET role = 'owner' WHERE role = 'client';

DROP POLICY IF EXISTS conversation_images_select_public ON storage.objects;

UPDATE storage.buckets
SET public = false
WHERE id = 'conversation-images';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'conversation-images')
     AND NOT EXISTS (
       SELECT 1 FROM storage.objects WHERE bucket_id = 'conversation-images' LIMIT 1
     )
  THEN
    DELETE FROM storage.buckets WHERE id = 'conversation-images';
  ELSIF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'conversation-images') THEN
    RAISE NOTICE 'conversation-images bucket retained (still has objects); empty via Storage API then drop';
  END IF;
EXCEPTION
  WHEN undefined_table THEN
    NULL;
END $$;
