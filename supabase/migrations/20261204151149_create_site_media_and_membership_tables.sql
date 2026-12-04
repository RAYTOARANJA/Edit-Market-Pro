-- Public display assets (small site media and custom fonts only).
-- Large product downloads and long-form video previews should stay on external hosts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  26214400,
  array[
    'image/jpeg','image/png','image/webp','image/gif','image/svg+xml',
    'video/mp4','video/webm',
    'font/ttf','font/otf','font/woff','font/woff2',
    'application/font-sfnt','application/vnd.ms-opentype','application/font-woff','application/font-woff2',
    'application/octet-stream'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists site_media_public_read on storage.objects;
create policy site_media_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'site-media');

drop policy if exists site_media_admin_insert on storage.objects;
create policy site_media_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media' and (select private.is_admin()));

drop policy if exists site_media_admin_update on storage.objects;
create policy site_media_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()))
  with check (bucket_id = 'site-media' and (select private.is_admin()));

drop policy if exists site_media_admin_delete on storage.objects;
create policy site_media_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()));


-- Membership records are separate from one-off product orders.
create table if not exists public.membership_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  provider text not null check (provider in ('stripe','papi','admin')),
  provider_customer_id text,
  provider_subscription_id text unique,
  checkout_reference text unique,
  status text not null default 'pending' check (status in ('pending','active','past_due','cancelled','expired')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.membership_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  membership_subscription_id uuid references public.membership_subscriptions(id) on delete set null,
  provider text not null check (provider in ('stripe','papi')),
  merchant_reference text not null unique,
  notification_token text,
  provider_reference text,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null check (currency in ('EUR','MGA')),
  status text not null default 'pending' check (status in ('pending','succeeded','failed','expired')),
  expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists membership_subscriptions_user_created_idx
  on public.membership_subscriptions(user_id, created_at desc);
create index if not exists membership_subscriptions_status_end_idx
  on public.membership_subscriptions(status, current_period_end);
create index if not exists membership_attempts_user_created_idx
  on public.membership_payment_attempts(user_id, created_at desc);

alter table public.membership_subscriptions enable row level security;
alter table public.membership_payment_attempts enable row level security;

drop policy if exists membership_subscriptions_read_own on public.membership_subscriptions;
create policy membership_subscriptions_read_own on public.membership_subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists membership_subscriptions_admin_update on public.membership_subscriptions;
create policy membership_subscriptions_admin_update on public.membership_subscriptions
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
drop policy if exists membership_attempts_read_own on public.membership_payment_attempts;
create policy membership_attempts_read_own on public.membership_payment_attempts
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
