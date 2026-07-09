-- Squashed schema migration (replaces migrations through 20260707130000)
-- Generated: 2026-07-08T10:31:09Z

-- >>> from 20260211120000_initial_schema.sql
-- Matches prior app schema (businesses, services, goods, reviews).
-- Apply with Supabase CLI: `supabase db push` (linked project) or `supabase migration up` (local).

CREATE TABLE IF NOT EXISTS public.businesses (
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
    social_links JSONB
);

CREATE UNIQUE INDEX IF NOT EXISTS businesses_slug_key ON public.businesses (slug);
CREATE UNIQUE INDEX IF NOT EXISTS businesses_email_key ON public.businesses (email);

CREATE TABLE IF NOT EXISTS public.services (
    id SERIAL PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE ON UPDATE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    duration INTEGER NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    category TEXT,
    image TEXT,
    active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.goods (
    id SERIAL PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE ON UPDATE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    category TEXT,
    image TEXT,
    active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.reviews (
    id SERIAL PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE ON UPDATE CASCADE,
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    author_name TEXT,
    submitter_fingerprint TEXT NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- >>> from 20260512130000_grant_api_public_business_catalog.sql
-- Tables created in SQL migrations are not auto-exposed to PostgREST roles the way
-- dashboard-created tables are. Without these grants, API calls using the service
-- role JWT return: permission denied for table businesses (and related tables).

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.businesses TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.services TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.goods TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.reviews TO service_role;

GRANT SELECT ON TABLE public.businesses TO anon, authenticated;
GRANT SELECT ON TABLE public.services TO anon, authenticated;
GRANT SELECT ON TABLE public.goods TO anon, authenticated;
GRANT SELECT ON TABLE public.reviews TO anon, authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;


-- >>> from 20260514120000_business_members.sql
-- Per-business RBAC: admin, editor, viewer (legacy labels).
-- Deployments that applied this migration: run 20260515100000_rename_business_member_roles.sql to get owner, admin, client.

CREATE TYPE public.business_member_role AS ENUM ('admin', 'editor', 'viewer');

CREATE TABLE public.business_members (
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  business_id INTEGER NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE,
  role public.business_member_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, business_id)
);

CREATE INDEX business_members_business_id_idx ON public.business_members (business_id);

-- App uses service_role only for this table (no direct client access).
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.business_members TO service_role;


-- >>> from 20260515100000_rename_business_member_roles.sql
-- Align business_member_role with product naming: owner, admin, client.
-- Maps prior values: admin → owner, editor → admin, viewer → client.

ALTER TYPE public.business_member_role RENAME VALUE 'admin' TO 'owner';
ALTER TYPE public.business_member_role RENAME VALUE 'editor' TO 'admin';
ALTER TYPE public.business_member_role RENAME VALUE 'viewer' TO 'client';


-- >>> from 20260516100000_user_profile_avatars.sql
-- Public bucket for profile images; object paths are `{auth.uid()}/...` enforced by RLS.

INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

-- Public read (bucket is public; objects still need a SELECT policy when RLS is on).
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


-- >>> from 20260517100000_user_profiles_and_business_owners.sql
-- Global user role + subscription; business ownership via owner_user_id.
-- Replaces per-business business_members RBAC.

CREATE TYPE public.user_role AS ENUM ('client', 'owner', 'admin');
CREATE TYPE public.subscription_tier AS ENUM ('free', 'pro', 'pro_plus');

CREATE TABLE public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'client',
  subscription_tier public.subscription_tier NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX profiles_role_idx ON public.profiles (role);

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES auth.users (id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS businesses_owner_user_id_idx ON public.businesses (owner_user_id);

-- Backfill business owners from business_members (earliest owner per business wins).
UPDATE public.businesses b
SET owner_user_id = sub.user_id
FROM (
  SELECT DISTINCT ON (business_id) business_id, user_id
  FROM public.business_members
  WHERE role::text = 'owner'
  ORDER BY business_id, created_at ASC
) sub
WHERE b.id = sub.business_id
  AND b.owner_user_id IS NULL;

-- Seed profiles for users with membership rows.
INSERT INTO public.profiles (user_id, role, subscription_tier)
SELECT
  bm.user_id,
  CASE
    WHEN bool_or(bm.role::text = 'owner') THEN 'owner'::public.user_role
    WHEN bool_or(bm.role::text = 'admin') THEN 'admin'::public.user_role
    ELSE 'client'::public.user_role
  END,
  'free'::public.subscription_tier
FROM public.business_members bm
GROUP BY bm.user_id
ON CONFLICT (user_id) DO UPDATE
SET role = EXCLUDED.role,
    updated_at = now();

-- Override / fill from auth.users sign-up metadata where present.
INSERT INTO public.profiles (user_id, role, subscription_tier)
SELECT
  u.id,
  CASE
    WHEN u.raw_user_meta_data->>'account_kind' IN ('owner', 'team_staff') THEN 'owner'::public.user_role
    WHEN u.raw_user_meta_data->>'account_kind' IN ('client', 'customer') THEN 'client'::public.user_role
    ELSE 'client'::public.user_role
  END,
  'free'::public.subscription_tier
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = u.id)
ON CONFLICT (user_id) DO NOTHING;

UPDATE public.profiles p
SET role = CASE
    WHEN u.raw_user_meta_data->>'account_kind' = 'owner' THEN 'owner'::public.user_role
    WHEN u.raw_user_meta_data->>'account_kind' IN ('client', 'customer') THEN 'client'::public.user_role
    ELSE p.role
  END,
  updated_at = now()
FROM auth.users u
WHERE p.user_id = u.id
  AND u.raw_user_meta_data->>'account_kind' IN ('owner', 'client', 'customer');

-- App uses service_role for profiles and businesses (no direct client CRUD).
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO service_role;

DROP TABLE IF EXISTS public.business_members;
DROP TYPE IF EXISTS public.business_member_role;


-- >>> from 20260517160000_catalogue_item_ratings.sql
-- Per-item catalogue ratings (denormalized aggregates on services and goods).

ALTER TABLE public.services
    ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3, 2) NULL,
    ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.goods
    ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3, 2) NULL,
    ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0;

-- Demo Cafe: seed ratings for selected services (by name).
UPDATE public.services AS s
SET
    average_rating = v.average_rating,
    review_count = v.review_count
FROM public.businesses AS b
INNER JOIN (
    VALUES
        ('Espresso drink', 4.80, 12),
        ('Cortado', 4.50, 6),
        ('Cappuccino', 4.70, 9),
        ('Flat white', 4.90, 15),
        ('Pour-over V60', 4.85, 11),
        ('Cold brew', 4.60, 8),
        ('Chai latte', 4.40, 5),
        ('Americano', 4.30, 4),
        ('Mocha', 4.55, 7),
        ('Iced latte', 4.65, 10),
        ('Nitro cold brew', 4.75, 13),
        ('Lunch combo', 4.80, 18),
        ('Avocado toast', 4.70, 14),
        ('Brewing masterclass', 5.00, 22)
) AS v(name, average_rating, review_count) ON b.slug = 'demo-cafe'
WHERE s.business_id = b.id AND s.name = v.name;

-- Explicitly unrated beverages (NULL average, zero count).
UPDATE public.services AS s
SET average_rating = NULL, review_count = 0
FROM public.businesses AS b
WHERE s.business_id = b.id
    AND b.slug = 'demo-cafe'
    AND s.name IN (
        'Matcha latte',
        'Fresh orange juice',
        'Seasonal signature drink',
        'Hot chocolate',
        'Lemon iced tea',
        'Sparkling water',
        'Turmeric golden milk',
        'Hibiscus refresher',
        'Rose latte'
    );

-- Demo Cafe: seed ratings for selected goods.
UPDATE public.goods AS g
SET
    average_rating = v.average_rating,
    review_count = v.review_count
FROM public.businesses AS b
INNER JOIN (
    VALUES
        ('House blend beans', 4.70, 24),
        ('Colombia microlot', 4.90, 16),
        ('Reusable cup 12oz', 4.50, 31),
        ('Ceramic mug', 4.60, 12),
        ('Maple oat cookies', 4.80, 19)
) AS v(name, average_rating, review_count) ON b.slug = 'demo-cafe'
WHERE g.business_id = b.id AND g.name = v.name;


-- >>> from 20260518120000_rename_goods_to_products.sql
-- Rename catalog table goods → products (data, constraints, and grants preserved).
ALTER TABLE IF EXISTS public.goods RENAME TO products;


-- >>> from 20260518130000_business_catalog_categories.sql
-- Custom catalogue category tabs (services vs products), independent of item rows.
ALTER TABLE public.businesses
ADD COLUMN IF NOT EXISTS catalog_categories JSONB;

COMMENT ON COLUMN public.businesses.catalog_categories IS
  'Optional { "services": string[], "products": string[] } for empty catalogue tabs.';


-- >>> from 20260518140000_drop_services_duration.sql
-- Remove service duration; no longer used in product UI or API.
ALTER TABLE public.services DROP COLUMN IF EXISTS duration;


-- >>> from 20260518150000_catalog_sort_order.sql
-- Persisted catalogue item order within business + category.

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

UPDATE public.services AS s
SET sort_order = sub.rn
FROM (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY business_id, COALESCE(category, '')
      ORDER BY id
    ) - 1 AS rn
  FROM public.services
) AS sub
WHERE s.id = sub.id;

UPDATE public.products AS p
SET sort_order = sub.rn
FROM (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY business_id, COALESCE(category, '')
      ORDER BY id
    ) - 1 AS rn
  FROM public.products
) AS sub
WHERE p.id = sub.id;

CREATE INDEX IF NOT EXISTS services_business_category_sort_idx
  ON public.services (business_id, category, sort_order);

CREATE INDEX IF NOT EXISTS products_business_category_sort_idx
  ON public.products (business_id, category, sort_order);


-- >>> from 20260520120000_support_messages.sql
-- Platform support / contact form submissions (review in Supabase dashboard).

CREATE TABLE IF NOT EXISTS public.support_messages (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL,
    locale TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS support_messages_created_at_idx
    ON public.support_messages (created_at DESC);

COMMENT ON TABLE public.support_messages IS 'User-submitted help / contact messages from the app.';


-- >>> from 20260521095256_business_conversations.sql
-- Client ↔ business owner messaging (one thread per client per listing).

CREATE TABLE IF NOT EXISTS public.business_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id INT NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE,
    client_user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    owner_user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT business_conversations_business_client_unique UNIQUE (business_id, client_user_id)
);

CREATE INDEX IF NOT EXISTS business_conversations_client_updated_idx
    ON public.business_conversations (client_user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS business_conversations_owner_updated_idx
    ON public.business_conversations (owner_user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.conversation_messages (
    id BIGSERIAL PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES public.business_conversations (id) ON DELETE CASCADE,
    sender_user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (char_length(body) >= 1 AND char_length(body) <= 2000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS conversation_messages_conversation_created_idx
    ON public.conversation_messages (conversation_id, created_at DESC);

COMMENT ON TABLE public.business_conversations IS 'One messaging thread per signed-in client per business listing.';
COMMENT ON TABLE public.conversation_messages IS 'Messages within a business conversation thread.';

-- RLS (defense in depth; API uses service_role with explicit checks).
ALTER TABLE public.business_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY business_conversations_select_participant ON public.business_conversations
    FOR SELECT
    TO authenticated
    USING (
        auth.uid() = client_user_id
        OR auth.uid() = owner_user_id
    );

CREATE POLICY business_conversations_insert_client ON public.business_conversations
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = client_user_id);

CREATE POLICY business_conversations_update_participant ON public.business_conversations
    FOR UPDATE
    TO authenticated
    USING (
        auth.uid() = client_user_id
        OR auth.uid() = owner_user_id
    )
    WITH CHECK (
        auth.uid() = client_user_id
        OR auth.uid() = owner_user_id
    );

CREATE POLICY conversation_messages_select_participant ON public.conversation_messages
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.business_conversations c
            WHERE c.id = conversation_id
              AND (c.client_user_id = auth.uid() OR c.owner_user_id = auth.uid())
        )
    );

CREATE POLICY conversation_messages_insert_participant ON public.conversation_messages
    FOR INSERT
    TO authenticated
    WITH CHECK (
        sender_user_id = auth.uid()
        AND EXISTS (
            SELECT 1
            FROM public.business_conversations c
            WHERE c.id = conversation_id
              AND (c.client_user_id = auth.uid() OR c.owner_user_id = auth.uid())
        )
    );

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.business_conversations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.conversation_messages TO service_role;

GRANT SELECT, INSERT, UPDATE ON TABLE public.business_conversations TO authenticated;
GRANT SELECT, INSERT ON TABLE public.conversation_messages TO authenticated;

GRANT USAGE, SELECT ON SEQUENCE public.conversation_messages_id_seq TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.conversation_messages_id_seq TO authenticated;


-- >>> from 20260521120000_conversation_read_receipts.sql
-- Per-participant read position for message read receipts.

ALTER TABLE public.business_conversations
    ADD COLUMN IF NOT EXISTS client_last_read_message_id BIGINT
        REFERENCES public.conversation_messages (id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS owner_last_read_message_id BIGINT
        REFERENCES public.conversation_messages (id) ON DELETE SET NULL;

COMMENT ON COLUMN public.business_conversations.client_last_read_message_id IS
    'Latest message id the client has seen in this thread.';
COMMENT ON COLUMN public.business_conversations.owner_last_read_message_id IS
    'Latest message id the owner has seen in this thread.';


-- >>> from 20260521143000_conversation_message_images.sql
-- Image attachments for conversation messages.

ALTER TABLE public.conversation_messages
    ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE public.conversation_messages
    DROP CONSTRAINT IF EXISTS conversation_messages_body_check;

ALTER TABLE public.conversation_messages
    ADD CONSTRAINT conversation_messages_content_check CHECK (
        char_length(body) <= 2000
        AND (
            char_length(trim(body)) >= 1
            OR NULLIF(trim(image_url), '') IS NOT NULL
        )
    );

COMMENT ON COLUMN public.conversation_messages.image_url IS
    'Public URL of an optional image attachment.';

INSERT INTO storage.buckets (id, name, public)
VALUES ('conversation-images', 'conversation-images', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

CREATE POLICY conversation_images_select_public
    ON storage.objects FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'conversation-images');


-- >>> from 20260522110000_support_message_attachments.sql
-- Optional file attachments for platform contact/support messages (private storage).

ALTER TABLE public.support_messages
    ADD COLUMN IF NOT EXISTS attachments JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.support_messages.attachments IS
    'Array of metadata objects: [{ object_path, original_filename, content_type, size_bytes }]. Objects live in bucket support-contact-uploads.';

INSERT INTO storage.buckets (id, name, public)
VALUES ('support-contact-uploads', 'support-contact-uploads', false)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;


-- >>> from 20260522120000_business_page_active.sql
-- Free plan allows one active seller page; additional owned pages stay inactive until upgraded or switched.
ALTER TABLE public.businesses
ADD COLUMN IF NOT EXISTS page_active BOOLEAN NOT NULL DEFAULT true;

COMMENT ON COLUMN public.businesses.page_active IS
  'When false, the page is hidden from public catalog and owner mutations are blocked. Free tier allows one active page per owner.';

CREATE INDEX IF NOT EXISTS businesses_owner_page_active_idx
  ON public.businesses (owner_user_id, page_active)
  WHERE owner_user_id IS NOT NULL;


-- >>> from 20260526120000_business_portfolio_images.sql
-- Public bucket for business portfolio gallery images on owner pages.

INSERT INTO storage.buckets (id, name, public)
VALUES ('business-portfolio-images', 'business-portfolio-images', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

CREATE POLICY business_portfolio_images_select_public
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'business-portfolio-images');


-- >>> from 20260526130000_catalog_item_currency.sql
-- Per-item currency for services and products (USD, EUR, RUB, BYN).

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'services_currency_check'
  ) THEN
    ALTER TABLE public.services
      ADD CONSTRAINT services_currency_check
      CHECK (currency IN ('USD', 'EUR', 'RUB', 'BYN'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_currency_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_currency_check
      CHECK (currency IN ('USD', 'EUR', 'RUB', 'BYN'));
  END IF;
END $$;


-- >>> from 20260528145500_create_business_follows.sql
-- Follows for public business pages (global follower counts).
-- Kept simple: keyed by (business_id, follower_fingerprint).

create table if not exists public.business_follows (
  business_id integer not null references public.businesses (id) on delete cascade,
  follower_fingerprint text not null,
  created_at timestamptz not null default now(),
  primary key (business_id, follower_fingerprint)
);

create index if not exists business_follows_business_id_idx
  on public.business_follows (business_id);

grant select, insert, update, delete on table public.business_follows to service_role;



-- >>> from 20260528150000_grant_business_follows.sql
-- PostgREST / service role access for follower counts (see 20260512130000_grant_api_public_business_catalog.sql).

grant select, insert, update, delete on table public.business_follows to service_role;


-- >>> from 20260601183000_catalog_item_images_array.sql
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


-- >>> from 20260601200000_review_images.sql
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


-- >>> from 20260602101000_item_scoped_reviews.sql
-- Scope reviews to a specific catalog item (service or product) when provided.

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS item_kind TEXT,
  ADD COLUMN IF NOT EXISTS item_id INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'reviews_item_scope_pair_check'
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_item_scope_pair_check
      CHECK (
        (item_kind IS NULL AND item_id IS NULL)
        OR (item_kind IN ('service', 'product') AND item_id IS NOT NULL)
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS reviews_item_scope_idx
  ON public.reviews (business_id, item_kind, item_id, created_at DESC);


-- >>> from 20260606104000_grant_support_messages.sql
-- Ensure API roles used in CI can write support contact submissions.
-- Local environments may work with broader privileges; CI should be explicit.

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.support_messages
    TO service_role;

GRANT USAGE, SELECT ON SEQUENCE public.support_messages_id_seq
    TO service_role;


-- >>> from 20260619132000_bepaid_owner_subscriptions.sql
ALTER TABLE public.profiles
  ADD COLUMN bepaid_customer_id text,
  ADD COLUMN bepaid_subscription_id text,
  ADD COLUMN bepaid_subscription_state text,
  ADD COLUMN bepaid_plan_id text,
  ADD COLUMN bepaid_active_to timestamptz;

CREATE UNIQUE INDEX profiles_bepaid_customer_id_uidx
  ON public.profiles (bepaid_customer_id)
  WHERE bepaid_customer_id IS NOT NULL;

CREATE UNIQUE INDEX profiles_bepaid_subscription_id_uidx
  ON public.profiles (bepaid_subscription_id)
  WHERE bepaid_subscription_id IS NOT NULL;

CREATE INDEX profiles_bepaid_subscription_state_idx
  ON public.profiles (bepaid_subscription_state)
  WHERE bepaid_subscription_state IS NOT NULL;


-- >>> from 20260622120000_production_rls_hardening.sql
-- Production hardening: RLS on all domain tables + revoke direct PostgREST access.
--
-- Access model:
--   • Route Handlers / domain server/ use service_role (bypasses RLS).
--   • Browser publishable key: Supabase Auth + avatar Storage only.
--   • Messaging tables keep authenticated grants with participant RLS (defense in depth).
--
-- Without this migration, anon/authenticated roles had SELECT on businesses (incl. password),
-- services, products, and reviews with no RLS — anyone with the publishable key could
-- query those tables directly via PostgREST.

-- -----------------------------------------------------------------------------
-- Grants: service_role is the only database role used for domain CRUD
-- -----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.businesses,
  public.services,
  public.products,
  public.reviews,
  public.profiles,
  public.support_messages,
  public.business_follows,
  public.business_conversations,
  public.conversation_messages
TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- -----------------------------------------------------------------------------
-- Revoke direct Data API access on domain tables
-- -----------------------------------------------------------------------------
REVOKE ALL ON TABLE public.businesses FROM anon, authenticated;
REVOKE ALL ON TABLE public.services FROM anon, authenticated;
REVOKE ALL ON TABLE public.products FROM anon, authenticated;
REVOKE ALL ON TABLE public.reviews FROM anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.support_messages FROM anon, authenticated;
REVOKE ALL ON TABLE public.business_follows FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

DO $$
BEGIN
  EXECUTE 'REVOKE ALL ON TABLE public.goods FROM anon, authenticated';
EXCEPTION
  WHEN undefined_table THEN
    NULL;
END $$;

-- -----------------------------------------------------------------------------
-- Enable RLS (service_role bypasses; anon/authenticated denied without policies)
-- -----------------------------------------------------------------------------
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_messages ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Messaging: participant access remains available to authenticated direct clients
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS business_conversations_select_participant
  ON public.business_conversations;
DROP POLICY IF EXISTS business_conversations_insert_client
  ON public.business_conversations;
DROP POLICY IF EXISTS business_conversations_update_participant
  ON public.business_conversations;
DROP POLICY IF EXISTS conversation_messages_select_participant
  ON public.conversation_messages;
DROP POLICY IF EXISTS conversation_messages_insert_participant
  ON public.conversation_messages;

CREATE POLICY business_conversations_select_participant ON public.business_conversations
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = client_user_id
    OR (SELECT auth.uid()) = owner_user_id
  );

CREATE POLICY business_conversations_insert_client ON public.business_conversations
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = client_user_id);

CREATE POLICY business_conversations_update_participant ON public.business_conversations
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = client_user_id
    OR (SELECT auth.uid()) = owner_user_id
  )
  WITH CHECK (
    (SELECT auth.uid()) = client_user_id
    OR (SELECT auth.uid()) = owner_user_id
  );

CREATE POLICY conversation_messages_select_participant ON public.conversation_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.business_conversations c
      WHERE c.id = conversation_id
        AND (
          c.client_user_id = (SELECT auth.uid())
          OR c.owner_user_id = (SELECT auth.uid())
        )
    )
  );

CREATE POLICY conversation_messages_insert_participant ON public.conversation_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.business_conversations c
      WHERE c.id = conversation_id
        AND (
          c.client_user_id = (SELECT auth.uid())
          OR c.owner_user_id = (SELECT auth.uid())
        )
    )
  );

GRANT SELECT, INSERT, UPDATE ON TABLE public.business_conversations TO authenticated;
GRANT SELECT, INSERT ON TABLE public.conversation_messages TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.conversation_messages_id_seq TO authenticated;

-- -----------------------------------------------------------------------------
-- Storage: public buckets are readable by URL, but not listable through the API
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "avatars_select_public"
  ON storage.objects;
DROP POLICY IF EXISTS business_portfolio_images_select_public
  ON storage.objects;
DROP POLICY IF EXISTS conversation_images_select_public
  ON storage.objects;
DROP POLICY IF EXISTS review_images_select_public
  ON storage.objects;

CREATE POLICY "avatars_select_public"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'avatars'
    AND storage.allow_any_operation(
      ARRAY['object.get_authenticated_info', 'object.get_authenticated']
    )
  );

CREATE POLICY business_portfolio_images_select_public
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'business-portfolio-images'
    AND storage.allow_any_operation(
      ARRAY['object.get_authenticated_info', 'object.get_authenticated']
    )
  );

CREATE POLICY conversation_images_select_public
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'conversation-images'
    AND storage.allow_any_operation(
      ARRAY['object.get_authenticated_info', 'object.get_authenticated']
    )
  );

CREATE POLICY review_images_select_public
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'review-images'
    AND storage.allow_any_operation(
      ARRAY['object.get_authenticated_info', 'object.get_authenticated']
    )
  );

UPDATE storage.buckets
SET public = false
WHERE id = 'support-contact-uploads';

COMMENT ON TABLE public.businesses IS
  'Seller listings. Client PostgREST access revoked; app uses /api/* with service_role.';
COMMENT ON TABLE public.profiles IS
  'Global user role and billing fields. service_role only; RLS enabled with no client policies.';
COMMENT ON TABLE public.support_messages IS
  'Platform contact form submissions. service_role only.';


-- >>> from 20260622144907_explicit_api_owned_rls_policies.sql
-- Add explicit deny-all RLS policies for tables owned by the Next.js API layer.
--
-- The app performs domain CRUD through Route Handlers with the service_role
-- client. These policies keep anon/authenticated PostgREST access closed while
-- avoiding an ambiguous "RLS enabled with no policies" state in Supabase.

DROP POLICY IF EXISTS businesses_api_only
  ON public.businesses;
CREATE POLICY businesses_api_only
  ON public.businesses
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS services_api_only
  ON public.services;
CREATE POLICY services_api_only
  ON public.services
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS products_api_only
  ON public.products;
CREATE POLICY products_api_only
  ON public.products
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS reviews_api_only
  ON public.reviews;
CREATE POLICY reviews_api_only
  ON public.reviews
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS profiles_api_only
  ON public.profiles;
CREATE POLICY profiles_api_only
  ON public.profiles
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS support_messages_api_only
  ON public.support_messages;
CREATE POLICY support_messages_api_only
  ON public.support_messages
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS business_follows_api_only
  ON public.business_follows;
CREATE POLICY business_follows_api_only
  ON public.business_follows
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);


-- >>> from 20260622145501_remove_public_storage_list_policies.sql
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


-- >>> from 20260623120000_conversation_requested_item.sql
-- Link a shopper request line to a conversation thread (shared by client and owner UIs).

ALTER TABLE public.business_conversations
    ADD COLUMN IF NOT EXISTS requested_item_kind TEXT
        CHECK (requested_item_kind IS NULL OR requested_item_kind IN ('service', 'product')),
    ADD COLUMN IF NOT EXISTS requested_item_id INT;

COMMENT ON COLUMN public.business_conversations.requested_item_kind IS
    'Catalog kind the client is discussing in this thread.';
COMMENT ON COLUMN public.business_conversations.requested_item_id IS
    'Catalog item id the client is discussing in this thread.';


-- >>> from 20260623130000_catalog_item_slugs.sql
-- Per-business URL slugs for public service/product pages (SEO).

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS slug TEXT;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS slug TEXT;

-- Backfill from name: lowercase, non-alphanumerics to hyphens.
UPDATE public.services
SET slug = LEFT(
  TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(name)), '[^a-z0-9]+', '-', 'g')),
  48
)
WHERE slug IS NULL OR TRIM(slug) = '';

UPDATE public.products
SET slug = LEFT(
  TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(name)), '[^a-z0-9]+', '-', 'g')),
  48
)
WHERE slug IS NULL OR TRIM(slug) = '';

UPDATE public.services SET slug = 'item' WHERE slug IS NULL OR TRIM(slug) = '';
UPDATE public.products SET slug = 'item' WHERE slug IS NULL OR TRIM(slug) = '';

-- Deduplicate slugs within each business (append -2, -3, …).
DO $$
DECLARE
  rec RECORD;
  candidate TEXT;
  suffix INT;
BEGIN
  FOR rec IN
    SELECT id, business_id, slug
    FROM public.services
    ORDER BY business_id, id
  LOOP
    candidate := rec.slug;
    suffix := 2;
    WHILE EXISTS (
      SELECT 1
      FROM public.services s
      WHERE s.business_id = rec.business_id
        AND s.slug = candidate
        AND s.id < rec.id
    ) LOOP
      candidate := rec.slug || '-' || suffix::TEXT;
      suffix := suffix + 1;
    END LOOP;

    IF candidate <> rec.slug THEN
      UPDATE public.services SET slug = candidate WHERE id = rec.id;
    END IF;
  END LOOP;

  FOR rec IN
    SELECT id, business_id, slug
    FROM public.products
    ORDER BY business_id, id
  LOOP
    candidate := rec.slug;
    suffix := 2;
    WHILE EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.business_id = rec.business_id
        AND p.slug = candidate
        AND p.id < rec.id
    ) LOOP
      candidate := rec.slug || '-' || suffix::TEXT;
      suffix := suffix + 1;
    END LOOP;

    IF candidate <> rec.slug THEN
      UPDATE public.products SET slug = candidate WHERE id = rec.id;
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.services
  ALTER COLUMN slug SET NOT NULL;

ALTER TABLE public.products
  ALTER COLUMN slug SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS services_business_slug_key
  ON public.services (business_id, slug);

CREATE UNIQUE INDEX IF NOT EXISTS products_business_slug_key
  ON public.products (business_id, slug);


-- >>> from 20260624120000_fix_demo_addresses_for_city_seo.sql
-- Normalize demo business addresses for city-level explore SEO (Street, City, Country).

UPDATE public.businesses
SET address = '123 Main St, Minsk, Belarus'
WHERE slug = 'demo-cafe'
  AND address = '123 Main St';

UPDATE public.businesses
SET address = '456 Oak Ave, Minsk, Belarus'
WHERE slug = 'demo-salon'
  AND address = '456 Oak Ave';


-- >>> from 20260628120000_user_consumer_saved.sql
-- Per-user consumer saved data (favorites, requests, follows) for cross-device sync.

create table if not exists public.user_consumer_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_key text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_key)
);

create index if not exists user_consumer_favorites_user_created_idx
  on public.user_consumer_favorites (user_id, created_at);

create table if not exists public.user_consumer_requests (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_key text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_key)
);

create index if not exists user_consumer_requests_user_created_idx
  on public.user_consumer_requests (user_id, created_at);

create table if not exists public.user_consumer_active_request (
  user_id uuid primary key references auth.users (id) on delete cascade,
  item_key text,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_consumer_follows (
  user_id uuid not null references auth.users (id) on delete cascade,
  business_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, business_slug)
);

create index if not exists user_consumer_follows_user_created_idx
  on public.user_consumer_follows (user_id, created_at);

grant select, insert, update, delete on table public.user_consumer_favorites to service_role;
grant select, insert, update, delete on table public.user_consumer_requests to service_role;
grant select, insert, update, delete on table public.user_consumer_active_request to service_role;
grant select, insert, update, delete on table public.user_consumer_follows to service_role;

drop policy if exists user_consumer_favorites_api_only on public.user_consumer_favorites;
create policy user_consumer_favorites_api_only
  on public.user_consumer_favorites
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists user_consumer_requests_api_only on public.user_consumer_requests;
create policy user_consumer_requests_api_only
  on public.user_consumer_requests
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists user_consumer_active_request_api_only on public.user_consumer_active_request;
create policy user_consumer_active_request_api_only
  on public.user_consumer_active_request
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists user_consumer_follows_api_only on public.user_consumer_follows;
create policy user_consumer_follows_api_only
  on public.user_consumer_follows
  for all
  to anon, authenticated
  using (false)
  with check (false);

alter table public.user_consumer_favorites enable row level security;
alter table public.user_consumer_requests enable row level security;
alter table public.user_consumer_active_request enable row level security;
alter table public.user_consumer_follows enable row level security;


-- >>> from 20260628140000_review_author_user_id.sql
-- Link reviews to authenticated authors for a short post-submit edit window.

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS author_user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS reviews_author_user_id_idx
  ON public.reviews (author_user_id)
  WHERE author_user_id IS NOT NULL;


-- >>> from 20260707120000_privacy_consent_on_profiles.sql
-- Privacy consent audit fields for Belarus Law 99-Z compliance.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS privacy_policy_version TEXT,
  ADD COLUMN IF NOT EXISTS privacy_consented_at TIMESTAMPTZ;

COMMENT ON COLUMN public.profiles.privacy_policy_version IS
  'Version of the privacy policy accepted at registration.';
COMMENT ON COLUMN public.profiles.privacy_consented_at IS
  'Timestamp when the user gave consent to personal data processing.';


-- >>> from 20260707130000_support_message_reports.sql
-- Content moderation reports submitted via in-app Report buttons.

ALTER TABLE public.support_messages
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'contact',
  ADD COLUMN IF NOT EXISTS report_context JSONB;

COMMENT ON COLUMN public.support_messages.category IS
  'contact = help form; report = in-app content moderation report.';
COMMENT ON COLUMN public.support_messages.report_context IS
  'Structured report target metadata (targetType, ids, url, reason).';


