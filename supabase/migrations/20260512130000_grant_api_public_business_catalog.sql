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
