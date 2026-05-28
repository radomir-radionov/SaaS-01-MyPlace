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

