-- Remove service duration; no longer used in product UI or API.
ALTER TABLE public.services DROP COLUMN IF EXISTS duration;
