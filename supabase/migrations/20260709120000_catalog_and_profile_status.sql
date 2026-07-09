-- Catalog item lifecycle status + profile account status.
-- Replaces services/products.active boolean. Public visibility is enforced in
-- Route Handlers (service_role API gateway); RLS stays deny-all for anon/authenticated.

CREATE TYPE public.catalog_item_status AS ENUM (
  'pending',
  'active',
  'rejected',
  'hidden'
);

CREATE TYPE public.profile_status AS ENUM (
  'active',
  'banned',
  'warning'
);

-- ---------------------------------------------------------------------------
-- services
-- ---------------------------------------------------------------------------
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS status public.catalog_item_status;

UPDATE public.services
SET status = CASE
  WHEN active IS FALSE THEN 'hidden'::public.catalog_item_status
  ELSE 'active'::public.catalog_item_status
END
WHERE status IS NULL;

ALTER TABLE public.services
  ALTER COLUMN status SET DEFAULT 'pending'::public.catalog_item_status,
  ALTER COLUMN status SET NOT NULL;

ALTER TABLE public.services
  DROP COLUMN IF EXISTS active;

CREATE INDEX IF NOT EXISTS services_business_status_idx
  ON public.services (business_id, status);

COMMENT ON COLUMN public.services.status IS
  'pending = awaiting moderation; active = public; rejected = blocked; hidden = seller-hidden.';

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS status public.catalog_item_status;

UPDATE public.products
SET status = CASE
  WHEN active IS FALSE THEN 'hidden'::public.catalog_item_status
  ELSE 'active'::public.catalog_item_status
END
WHERE status IS NULL;

ALTER TABLE public.products
  ALTER COLUMN status SET DEFAULT 'pending'::public.catalog_item_status,
  ALTER COLUMN status SET NOT NULL;

ALTER TABLE public.products
  DROP COLUMN IF EXISTS active;

CREATE INDEX IF NOT EXISTS products_business_status_idx
  ON public.products (business_id, status);

COMMENT ON COLUMN public.products.status IS
  'pending = awaiting moderation; active = public; rejected = blocked; hidden = seller-hidden.';

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status public.profile_status NOT NULL DEFAULT 'active'::public.profile_status;

CREATE INDEX IF NOT EXISTS profiles_status_idx
  ON public.profiles (status);

COMMENT ON COLUMN public.profiles.status IS
  'active = normal; banned = blocked from catalog mutate and chat; warning = flagged, writes still allowed.';
