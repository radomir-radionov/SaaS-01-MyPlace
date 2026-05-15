-- Align business_member_role with product naming: owner, admin, client.
-- Maps prior values: admin → owner, editor → admin, viewer → client.

ALTER TYPE public.business_member_role RENAME VALUE 'admin' TO 'owner';
ALTER TYPE public.business_member_role RENAME VALUE 'editor' TO 'admin';
ALTER TYPE public.business_member_role RENAME VALUE 'viewer' TO 'client';
