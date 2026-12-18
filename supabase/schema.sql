-- iLitrato database schema for 7-day QR digital delivery
create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  storage_path text not null,
  layout text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  deleted_at timestamptz
);

alter table public.deliveries enable row level security;

grant all on table public.deliveries to service_role;

create index if not exists deliveries_expires_at_idx
  on public.deliveries (expires_at)
  where deleted_at is null;
