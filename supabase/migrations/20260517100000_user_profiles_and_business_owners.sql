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
  ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL;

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
