-- Per-business RBAC: admin, editor, viewer.
-- Existing businesses have no rows until backfilled (INSERT one admin per business_id as needed).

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
