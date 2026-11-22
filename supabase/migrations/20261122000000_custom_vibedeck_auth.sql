begin;

create table if not exists public.vibedeck_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  plan text not null default 'free',
  created_at timestamptz not null default now()
);

alter table public.vibedeck_users enable row level security;
revoke all on table public.vibedeck_users from public, anon, authenticated;

create table if not exists public.vibedeck_auth_rate_limits (
  bucket_key text primary key,
  attempts integer not null default 1,
  window_started_at timestamptz not null default now(),
  blocked_until timestamptz
);

alter table public.vibedeck_auth_rate_limits enable row level security;
revoke all on table public.vibedeck_auth_rate_limits from public, anon, authenticated;

insert into public.vibedeck_users (id, email, password_hash, plan, created_at)
select
  legacy.id,
  lower(btrim(legacy.email)),
  legacy.encrypted_password,
  case when subscription.status = 'active' then subscription.plan else 'free' end,
  coalesce(legacy.created_at, now())
from auth.users as legacy
left join public.vibedeck_subscriptions as subscription on subscription.user_id = legacy.id
where legacy.email is not null
  and legacy.encrypted_password is not null
  and legacy.encrypted_password <> ''
on conflict (email) do nothing;

commit;
