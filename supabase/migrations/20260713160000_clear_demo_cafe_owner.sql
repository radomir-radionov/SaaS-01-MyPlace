-- Demo Cafe is a shared preview page for all owners; clear any historical ownership.
UPDATE public.businesses
SET owner_user_id = NULL
WHERE slug = 'demo-cafe'
  AND owner_user_id IS NOT NULL;
