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
