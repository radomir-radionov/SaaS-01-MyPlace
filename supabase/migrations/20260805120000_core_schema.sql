-- Squashed core product schema (final state).
-- Replaces migrations through 20260802120000 (schema only).
-- Omits archived reviews / consumer-chat tables (never created).
-- Generated: 2026-08-05

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

CREATE TYPE public.user_role AS ENUM ('client', 'owner', 'admin');
CREATE TYPE public.subscription_tier AS ENUM ('free', 'pro', 'pro_plus');
CREATE TYPE public.catalog_item_status AS ENUM ('pending', 'active', 'rejected', 'hidden');
CREATE TYPE public.profile_status AS ENUM ('active', 'banned', 'warning');

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

CREATE TABLE public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'client',
  subscription_tier public.subscription_tier NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  stripe_subscription_status TEXT,
  stripe_price_id TEXT,
  stripe_current_period_end TIMESTAMPTZ,
  bepaid_customer_id TEXT,
  bepaid_subscription_id TEXT,
  bepaid_subscription_state TEXT,
  bepaid_plan_id TEXT,
  bepaid_active_to TIMESTAMPTZ,
  privacy_policy_version TEXT,
  privacy_consented_at TIMESTAMPTZ,
  status public.profile_status NOT NULL DEFAULT 'active'
);

CREATE INDEX profiles_role_idx ON public.profiles (role);
CREATE INDEX profiles_status_idx ON public.profiles (status);
CREATE UNIQUE INDEX profiles_stripe_customer_id_uidx
  ON public.profiles (stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;
CREATE UNIQUE INDEX profiles_stripe_subscription_id_uidx
  ON public.profiles (stripe_subscription_id)
  WHERE stripe_subscription_id IS NOT NULL;
CREATE INDEX profiles_stripe_subscription_status_idx
  ON public.profiles (stripe_subscription_status)
  WHERE stripe_subscription_status IS NOT NULL;
CREATE UNIQUE INDEX profiles_bepaid_customer_id_uidx
  ON public.profiles (bepaid_customer_id)
  WHERE bepaid_customer_id IS NOT NULL;
CREATE UNIQUE INDEX profiles_bepaid_subscription_id_uidx
  ON public.profiles (bepaid_subscription_id)
  WHERE bepaid_subscription_id IS NOT NULL;
CREATE INDEX profiles_bepaid_subscription_state_idx
  ON public.profiles (bepaid_subscription_state)
  WHERE bepaid_subscription_state IS NOT NULL;

COMMENT ON TABLE public.profiles IS
  'Global user role and billing fields. service_role only; RLS enabled with no client policies.';
COMMENT ON COLUMN public.profiles.privacy_policy_version IS
  'Version of the privacy policy accepted at registration.';
COMMENT ON COLUMN public.profiles.privacy_consented_at IS
  'Timestamp when the user gave consent to personal data processing.';
COMMENT ON COLUMN public.profiles.status IS
  'active = normal; banned = blocked from catalog mutate and chat; warning = flagged, writes still allowed.';

-- ---------------------------------------------------------------------------
-- Businesses
-- ---------------------------------------------------------------------------

CREATE TABLE public.businesses (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  business_hours TEXT,
  logo TEXT,
  banner TEXT,
  instagram TEXT,
  telegram TEXT,
  social_links JSONB,
  owner_user_id UUID REFERENCES auth.users (id) ON DELETE CASCADE,
  catalog_categories JSONB,
  page_active BOOLEAN NOT NULL DEFAULT true,
  map_latitude DOUBLE PRECISION,
  map_longitude DOUBLE PRECISION
);

CREATE UNIQUE INDEX businesses_slug_key ON public.businesses (slug);
CREATE UNIQUE INDEX businesses_email_key ON public.businesses (email);
CREATE INDEX businesses_owner_user_id_idx ON public.businesses (owner_user_id);
CREATE INDEX businesses_owner_page_active_idx
  ON public.businesses (owner_user_id, page_active)
  WHERE owner_user_id IS NOT NULL;

COMMENT ON TABLE public.businesses IS
  'Seller listings. Client PostgREST access revoked; app uses /api/* with service_role.';
COMMENT ON COLUMN public.businesses.catalog_categories IS
  'Optional { "services": string[], "products": string[] } for empty catalogue tabs.';
COMMENT ON COLUMN public.businesses.page_active IS
  'When false, the page is hidden from public catalog and owner mutations are blocked. Free tier allows one active page per owner.';

-- ---------------------------------------------------------------------------
-- Catalog: services + products
-- ---------------------------------------------------------------------------

CREATE TABLE public.services (
  id SERIAL PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON UPDATE CASCADE ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  category TEXT,
  image TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD'
    CHECK (currency IN ('USD', 'EUR', 'RUB', 'BYN')),
  images TEXT[] NOT NULL DEFAULT '{}'::text[]
    CHECK (cardinality(images) <= 6),
  slug TEXT NOT NULL,
  status public.catalog_item_status NOT NULL DEFAULT 'pending'
);

CREATE UNIQUE INDEX services_business_slug_key ON public.services (business_id, slug);
CREATE INDEX services_business_category_sort_idx
  ON public.services (business_id, category, sort_order);
CREATE INDEX services_business_status_idx ON public.services (business_id, status);

COMMENT ON COLUMN public.services.status IS
  'pending = awaiting moderation; active = public; rejected = blocked; hidden = seller-hidden.';

-- Sequence name retained as goods_id_seq for historical compatibility with remote.
CREATE SEQUENCE public.goods_id_seq AS integer START WITH 1 INCREMENT BY 1;

CREATE TABLE public.products (
  id INTEGER NOT NULL DEFAULT nextval('public.goods_id_seq') PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON UPDATE CASCADE ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  category TEXT,
  image TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD'
    CHECK (currency IN ('USD', 'EUR', 'RUB', 'BYN')),
  images TEXT[] NOT NULL DEFAULT '{}'::text[]
    CHECK (cardinality(images) <= 6),
  slug TEXT NOT NULL,
  status public.catalog_item_status NOT NULL DEFAULT 'pending'
);

ALTER SEQUENCE public.goods_id_seq OWNED BY public.products.id;

CREATE UNIQUE INDEX products_business_slug_key ON public.products (business_id, slug);
CREATE INDEX products_business_category_sort_idx
  ON public.products (business_id, category, sort_order);
CREATE INDEX products_business_status_idx ON public.products (business_id, status);

COMMENT ON COLUMN public.products.status IS
  'pending = awaiting moderation; active = public; rejected = blocked; hidden = seller-hidden.';

-- ---------------------------------------------------------------------------
-- Support messages
-- ---------------------------------------------------------------------------

CREATE TABLE public.support_messages (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  locale TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  category TEXT NOT NULL DEFAULT 'contact',
  report_context JSONB,
  read_at TIMESTAMPTZ
);

CREATE INDEX support_messages_created_at_idx
  ON public.support_messages (created_at DESC);
CREATE INDEX support_messages_unread_created_at_idx
  ON public.support_messages (created_at DESC)
  WHERE read_at IS NULL;

COMMENT ON TABLE public.support_messages IS
  'Platform contact form submissions. service_role only.';
COMMENT ON COLUMN public.support_messages.attachments IS
  'Array of metadata objects: [{ object_path, original_filename, content_type, size_bytes }]. Objects live in bucket support-contact-uploads.';
COMMENT ON COLUMN public.support_messages.category IS
  'contact = help form; report = in-app content moderation report.';
COMMENT ON COLUMN public.support_messages.report_context IS
  'Structured report target metadata (targetType, ids, url, reason).';
COMMENT ON COLUMN public.support_messages.read_at IS
  'When a platform admin marked the message as read (null = unread).';

-- ---------------------------------------------------------------------------
-- Grants + RLS (service_role API gateway; deny-all for anon/authenticated)
-- ---------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.businesses,
  public.services,
  public.products,
  public.profiles,
  public.support_messages
TO service_role;

GRANT USAGE, SELECT ON SEQUENCE
  public.businesses_id_seq,
  public.services_id_seq,
  public.goods_id_seq,
  public.support_messages_id_seq
TO service_role;

REVOKE ALL ON TABLE public.businesses FROM anon, authenticated;
REVOKE ALL ON TABLE public.services FROM anon, authenticated;
REVOKE ALL ON TABLE public.products FROM anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.support_messages FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY businesses_api_only
  ON public.businesses FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

CREATE POLICY services_api_only
  ON public.services FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

CREATE POLICY products_api_only
  ON public.products FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

CREATE POLICY profiles_api_only
  ON public.profiles FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

CREATE POLICY support_messages_api_only
  ON public.support_messages FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

-- ---------------------------------------------------------------------------
-- Storage buckets used by the live product
-- ---------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('avatars', 'avatars', true),
  ('support-contact-uploads', 'support-contact-uploads', false),
  ('business-portfolio-images', 'business-portfolio-images', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

CREATE POLICY "avatars_select_public"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'avatars');

CREATE POLICY "avatars_insert_own_folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND split_part(name, '/', 1) = (SELECT auth.uid())::text
  );

CREATE POLICY "avatars_update_own_folder"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND split_part(name, '/', 1) = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND split_part(name, '/', 1) = (SELECT auth.uid())::text
  );

CREATE POLICY "avatars_delete_own_folder"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND split_part(name, '/', 1) = (SELECT auth.uid())::text
  );

CREATE POLICY business_portfolio_images_select_public
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'business-portfolio-images');
