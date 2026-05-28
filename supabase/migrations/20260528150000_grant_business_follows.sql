-- PostgREST / service role access for follower counts (see 20260512130000_grant_api_public_business_catalog.sql).

grant select, insert, update, delete on table public.business_follows to service_role;
