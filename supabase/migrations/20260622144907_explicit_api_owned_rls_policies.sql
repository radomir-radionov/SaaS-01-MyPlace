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
