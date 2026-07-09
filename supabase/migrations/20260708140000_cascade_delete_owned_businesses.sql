-- When an auth user is deleted, remove businesses they own (and catalog via existing FK cascades).
-- Demo/seed pages keep owner_user_id NULL and are unaffected.

ALTER TABLE public.businesses
  DROP CONSTRAINT IF EXISTS businesses_owner_user_id_fkey;

ALTER TABLE public.businesses
  ADD CONSTRAINT businesses_owner_user_id_fkey
  FOREIGN KEY (owner_user_id) REFERENCES auth.users (id) ON DELETE CASCADE;
