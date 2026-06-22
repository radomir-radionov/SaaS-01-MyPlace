# Supabase Production RLS Checklist

This app uses an API-gateway data model:

- Browser code reads and writes domain data through `/api/*`.
- Route Handlers and domain `server/` modules use the server-only `service_role` client from `src/shared/lib/supabase/supabase-server.ts`.
- The browser publishable key is for Supabase Auth sessions and avatar Storage only.

The production RLS posture is therefore deny-by-default for direct PostgREST access to domain tables. Public reads and authenticated writes are enforced in Next.js Route Handlers, not by allowing `anon` or `authenticated` table access.

## Required Migration

Apply `supabase/migrations/20260622120000_production_rls_hardening.sql` before treating a Supabase project as production-ready.

That migration:

- Grants domain table and sequence access to `service_role`.
- Revokes direct `anon` and `authenticated` access from core domain tables.
- Enables RLS on all public domain tables.
- Keeps participant-scoped RLS for chat tables.
- Keeps public Storage buckets readable by object URL without allowing bucket listing.
- Keeps support contact uploads private.

Do not expose `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY` to the browser or any `NEXT_PUBLIC_*` variable. A leaked service key bypasses RLS.

## Environment Checks

Required production variables:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` or legacy `SUPABASE_SERVICE_ROLE_KEY`

The secret key must be the Supabase `service_role` JWT from Project Settings, not the publishable or anon key. The app rejects non-`service_role` JWTs in `getSupabaseAdmin()`, but production should fail configuration review before deploy.

CI and deployment platforms must store service-role values as secrets, not plain variables. The publishable key may be a normal variable, but `SUPABASE_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` must stay masked and server-only.

## Supabase Client Exposure Audit

Expected import shape:

- `getSupabaseAdmin()` is imported only by Route Handlers, scripts, tests, and domain `server/` modules.
- `createBrowserClient()` is isolated to `src/shared/lib/supabase/auth/client.ts` for reset-password recovery handling.
- `next.config.ts` inlines only `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`; never add service-role or database credentials there.

Useful audit command:

```bash
rg "NEXT_PUBLIC_.*SUPABASE|SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_PUBLISHABLE_KEY|getSupabaseAdmin|createBrowserClient"
```

Review every result before production. Any Client Component import of `getSupabaseAdmin()` or any `NEXT_PUBLIC_*` service-role variable is a blocker.

## Verification SQL

Run these in the Supabase SQL editor or via a privileged database connection after migrations are applied.

Check RLS is enabled:

```sql
select
  n.nspname as schema_name,
  c.relname as table_name,
  c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'businesses',
    'services',
    'products',
    'reviews',
    'profiles',
    'support_messages',
    'business_follows',
    'business_conversations',
    'conversation_messages'
  )
order by c.relname;
```

Every row should return `rls_enabled = true`.

Check direct table grants:

```sql
select
  grantee,
  table_name,
  privilege_type
from information_schema.table_privileges
where table_schema = 'public'
  and table_name in (
    'businesses',
    'services',
    'products',
    'reviews',
    'profiles',
    'support_messages',
    'business_follows',
    'business_conversations',
    'conversation_messages'
  )
  and grantee in ('anon', 'authenticated', 'service_role')
order by table_name, grantee, privilege_type;
```

Expected result:

- `service_role` has CRUD privileges on domain tables.
- `anon` has no privileges on these tables.
- `authenticated` has privileges only on `business_conversations` and `conversation_messages`.

Check policies:

```sql
select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

Expected result:

- Core domain tables have no `anon` or `authenticated` policies.
- `business_conversations` has participant policies for select, insert, and update.
- `conversation_messages` has participant policies for select and insert.

Check storage bucket visibility:

```sql
select
  id,
  public
from storage.buckets
where id in (
  'avatars',
  'conversation-images',
  'business-portfolio-images',
  'review-images',
  'support-contact-uploads'
)
order by id;
```

Expected result:

- `avatars`, `conversation-images`, `business-portfolio-images`, and `review-images` are public.
- `support-contact-uploads` is private.

Check storage object policies:

```sql
select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;
```

Expected result:

- Avatar policies allow public object reads and authenticated own-folder writes.
- Public media buckets have object-read policies only, using `storage.allow_any_operation(...)` so bucket listing stays blocked.
- `support-contact-uploads` has no public client access.

## Auth Security Advisor

Enable leaked-password protection in the Supabase dashboard:

1. Open Authentication settings for the production project.
2. Enable leaked-password protection under Auth security/password protections.
3. Re-run the Supabase Security Advisor.

This is a hosted Auth configuration warning, not an application SQL migration.

## Direct Access Smoke Tests

These checks should fail with permission errors for core tables when run as `anon` or `authenticated`:

```sql
begin;
set local role anon;
select count(*) from public.businesses;
rollback;

begin;
set local role authenticated;
select count(*) from public.profiles;
rollback;
```

The chat tables are the exception for `authenticated`, but RLS should return only rows where the request JWT user is a participant.

## Supabase CLI Checks

Use CLI discovery before running commands because Supabase CLI flags change over time:

```bash
supabase --help
supabase migration --help
supabase db --help
```

Recommended production checks:

```bash
supabase migration list
supabase db advisors
```

Do not apply migrations to a production project until the target project, backup posture, and expected migration list are confirmed.

## Known Production Follow-ups

- `businesses.password` is a legacy column and should be removed or neutralized in a separate reviewed migration once confirmed unused.
- Demo and seed migrations are still part of the migration chain. Do not run destructive cleanup without an explicit data-retention decision.
- Public media buckets expose objects to anyone with the URL. Keep upload paths server-controlled and avoid broad `storage.objects` SELECT policies unless product requirements change.
- This repo currently has no committed `supabase/config.toml`; dashboard auth, API, and storage settings should be documented or versioned before a multi-environment rollout.
