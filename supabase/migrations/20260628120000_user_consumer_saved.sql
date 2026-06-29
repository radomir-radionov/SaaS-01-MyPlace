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
