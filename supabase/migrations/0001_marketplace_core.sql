-- Edit Market Pro: core marketplace schema (payment-provider integration intentionally excluded).
create extension if not exists pgcrypto;

create table if not exists public.admin_allowlist (
  email text primary key check (email = lower(email))
);
insert into public.admin_allowlist(email)
values ('editmarketpronew@gmail.com')
on conflict (email) do nothing;

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_allowlist a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  whatsapp text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  title text not null,
  description text not null default '',
  software text not null default 'Universal',
  price_mga bigint not null default 0 check (price_mga >= 0),
  price_eur numeric(10,2) not null default 0 check (price_eur >= 0),
  old_price_eur numeric(10,2) check (old_price_eur is null or old_price_eur >= 0),
  formats text[] not null default '{}',
  compatibility text[] not null default '{}',
  cover_image_url text,
  preview_video_url text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Download targets are private. Never select this table directly from browser code.
create table if not exists public.product_downloads (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  external_url text,
  storage_path text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint product_download_target_check check (
    (external_url is not null and storage_path is null)
    or (external_url is null and storage_path is not null)
  )
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('EMP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  user_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled','refunded')),
  currency text not null check (currency in ('EUR','MGA')),
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  total numeric(12,2) not null default 0 check (total >= 0),
  payment_reference text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_title text not null,
  unit_price numeric(12,2) not null check (unit_price >= 0),
  currency text not null check (currency in ('EUR','MGA')),
  quantity integer not null default 1 check (quantity > 0)
);

create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  price_eur numeric(10,2) not null default 0 check (price_eur >= 0),
  duration_days integer,
  benefits jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

insert into public.membership_plans(name,slug,price_eur,duration_days,sort_order)
values
  ('Free','free',0,null,0),
  ('Pro','pro',20,30,1),
  ('Pro+','pro-plus',60,90,2),
  ('Elite','elite',120,180,3)
on conflict (slug) do nothing;

create table if not exists public.user_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.membership_plans(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  channel text not null default 'in_app' check (channel in ('in_app','email','whatsapp')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists products_status_created_idx on public.products(status, created_at desc);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists downloads_product_idx on public.product_downloads(product_id, sort_order);
create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists memberships_user_status_idx on public.user_memberships(user_id, status);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_downloads enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.membership_plans enable row level security;
alter table public.user_memberships enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.notifications enable row level security;
alter table public.site_settings enable row level security;
alter table public.admin_allowlist enable row level security;

create policy "profiles_select_own_or_admin" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_site_admin());
create policy "profiles_update_own_or_admin" on public.profiles for update to authenticated
using (id = auth.uid() or public.is_site_admin())
with check (id = auth.uid() or public.is_site_admin());

create policy "categories_public_read" on public.categories for select to anon, authenticated
using (is_active or public.is_site_admin());
create policy "categories_admin_manage" on public.categories for all to authenticated
using (public.is_site_admin()) with check (public.is_site_admin());

create policy "products_public_read_published" on public.products for select to anon, authenticated
using (status = 'published' or public.is_site_admin());
create policy "products_admin_manage" on public.products for all to authenticated
using (public.is_site_admin()) with check (public.is_site_admin());

create policy "downloads_admin_only" on public.product_downloads for all to authenticated
using (public.is_site_admin()) with check (public.is_site_admin());

create policy "orders_read_own_or_admin" on public.orders for select to authenticated
using (user_id = auth.uid() or public.is_site_admin());
create policy "orders_insert_own" on public.orders for insert to authenticated
with check (user_id = auth.uid() and status = 'pending');
create policy "orders_admin_update" on public.orders for update to authenticated
using (public.is_site_admin()) with check (public.is_site_admin());

create policy "order_items_read_owner_or_admin" on public.order_items for select to authenticated
using (
  public.is_site_admin() or exists (
    select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
  )
);
create policy "order_items_admin_manage" on public.order_items for all to authenticated
using (public.is_site_admin()) with check (public.is_site_admin());

create policy "membership_plans_public_read" on public.membership_plans for select to anon, authenticated
using (is_active or public.is_site_admin());
create policy "membership_plans_admin_manage" on public.membership_plans for all to authenticated
using (public.is_site_admin()) with check (public.is_site_admin());

create policy "memberships_read_own_or_admin" on public.user_memberships for select to authenticated
using (user_id = auth.uid() or public.is_site_admin());
create policy "memberships_admin_manage" on public.user_memberships for all to authenticated
using (public.is_site_admin()) with check (public.is_site_admin());

create policy "wishlist_manage_own" on public.wishlist_items for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications_read_own_or_admin" on public.notifications for select to authenticated
using (user_id = auth.uid() or public.is_site_admin());
create policy "notifications_update_own_or_admin" on public.notifications for update to authenticated
using (user_id = auth.uid() or public.is_site_admin())
with check (user_id = auth.uid() or public.is_site_admin());
create policy "notifications_admin_insert" on public.notifications for insert to authenticated
with check (public.is_site_admin());

create policy "settings_admin_only" on public.site_settings for all to authenticated
using (public.is_site_admin()) with check (public.is_site_admin());

-- A logged-in buyer can obtain a download target only after a paid order containing the product.
create or replace function public.get_owned_product_download(p_download_id uuid)
returns table (label text, external_url text, storage_path text)
language sql
stable
security definer
set search_path = public
as $$
  select d.label, d.external_url, d.storage_path
  from public.product_downloads d
  join public.order_items oi on oi.product_id = d.product_id
  join public.orders o on o.id = oi.order_id
  where d.id = p_download_id
    and d.is_active = true
    and o.user_id = auth.uid()
    and o.status = 'paid'
  limit 1;
$$;
revoke all on function public.get_owned_product_download(uuid) from public;
grant execute on function public.get_owned_product_download(uuid) to authenticated;

-- Private bucket for files uploaded by the administrator.
insert into storage.buckets(id,name,public)
values ('product-files','product-files',false)
on conflict (id) do nothing;

create policy "product_files_admin_read" on storage.objects for select to authenticated
using (bucket_id = 'product-files' and public.is_site_admin());
create policy "product_files_admin_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'product-files' and public.is_site_admin());
create policy "product_files_admin_update" on storage.objects for update to authenticated
using (bucket_id = 'product-files' and public.is_site_admin())
with check (bucket_id = 'product-files' and public.is_site_admin());
create policy "product_files_admin_delete" on storage.objects for delete to authenticated
using (bucket_id = 'product-files' and public.is_site_admin());
