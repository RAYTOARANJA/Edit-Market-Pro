-- Edit Market Pro — fresh Supabase project bootstrap
-- Generated from the live project schema on 2026-12-04.
-- Run once in a NEW Supabase project SQL Editor. Do NOT run on the existing production project.
-- This is an alternative to replaying the historical incremental migrations.
-- Supabase-managed auth and storage schemas must already exist.

create schema if not exists private;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  whatsapp_number text,
  country text,
  preferred_currency text not null default 'EUR' check (preferred_currency in ('EUR','MGA')),
  avatar_url text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  software text,
  cover_image_url text,
  background_video_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  slug text not null unique,
  short_description text,
  description text,
  thumbnail_url text,
  preview_image_url text,
  preview_video_url text,
  price_eur numeric not null default 0 check (price_eur >= 0),
  price_mga numeric not null default 0 check (price_mga >= 0),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  is_featured boolean not null default false,
  required_plan_code text check (required_plan_code is null or required_plan_code in ('pro','pro_plus','elite')),
  compatibility text[],
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  software text not null default 'Universal',
  formats text[] not null default '{}',
  old_price_eur numeric,
  downloads integer not null default 0,
  rating numeric not null default 0
);

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('free','pro','pro_plus','elite')),
  name text not null,
  description text,
  price_eur numeric not null default 0 check (price_eur >= 0),
  price_mga numeric not null default 0 check (price_mga >= 0),
  billing_interval text not null default 'monthly' check (billing_interval in ('monthly','quarterly','6_months','yearly','2_years','lifetime')),
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  order_number text not null unique default ('EMP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled','refunded')),
  currency text not null check (currency in ('EUR','MGA')),
  subtotal numeric not null check (subtotal >= 0),
  total numeric not null check (total >= 0),
  customer_email text,
  customer_whatsapp text,
  receipt_url text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_title text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_price numeric not null check (unit_price >= 0),
  currency text not null check (currency in ('EUR','MGA')),
  created_at timestamptz not null default now(),
  product_thumbnail_url text
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('stripe','papi','manual')),
  provider_reference text,
  status text not null default 'pending' check (status in ('pending','succeeded','failed','refunded')),
  amount numeric not null check (amount >= 0),
  currency text not null check (currency in ('EUR','MGA')),
  provider_payload jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid references public.plans(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','active','cancelled','expired','past_due')),
  provider text check (provider in ('stripe','papi','manual')),
  provider_subscription_id text,
  currency text not null default 'EUR' check (currency in ('EUR','MGA')),
  started_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  checkout_reference text,
  provider_customer_id text,
  cancel_at_period_end boolean not null default false
);

create table if not exists public.membership_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  membership_subscription_id uuid references public.subscriptions(id) on delete set null,
  provider text not null check (provider in ('stripe','papi')),
  merchant_reference text not null unique,
  notification_token text,
  provider_reference text,
  amount numeric not null check (amount >= 0),
  currency text not null check (currency in ('EUR','MGA')),
  status text not null default 'pending' check (status in ('pending','succeeded','failed','expired')),
  expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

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
    (external_url is not null and storage_path is null) or
    (external_url is null and storage_path is not null)
  )
);

create table if not exists public.product_delivery (
  product_id uuid primary key references public.products(id) on delete cascade,
  download_url text,
  storage_path text,
  delivery_instructions text,
  updated_at timestamptz not null default now(),
  constraint product_delivery_destination_check check (download_url is not null or storage_path is not null)
);

create table if not exists public.downloads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  download_count integer not null default 0 check (download_count >= 0),
  last_downloaded_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id,product_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  channel text not null default 'in_app' check (channel in ('in_app','email','whatsapp')),
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  message text not null,
  status text not null default 'queued' check (status in ('queued','sent','failed','read')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table if not exists public.whatsapp_campaigns (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  message text not null,
  status text not null default 'draft' check (status in ('draft','queued','sent','failed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table if not exists public.papi_payment_tokens (
  order_id uuid primary key references public.orders(id) on delete cascade,
  notification_token text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create unique index if not exists subscriptions_checkout_reference_uidx on public.subscriptions(checkout_reference) where checkout_reference is not null;
create index if not exists products_category_id_idx on public.products(category_id);
create index if not exists products_created_by_idx on public.products(created_by);
create index if not exists products_status_created_idx on public.products(status,created_at desc);
create index if not exists orders_user_id_idx on public.orders(user_id);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists order_items_product_id_idx on public.order_items(product_id);
create index if not exists payments_order_id_idx on public.payments(order_id);
create index if not exists subscriptions_plan_id_idx on public.subscriptions(plan_id);
create index if not exists subscriptions_user_id_idx on public.subscriptions(user_id);
create index if not exists membership_attempts_user_created_idx on public.membership_payment_attempts(user_id,created_at desc);
create index if not exists product_downloads_product_idx on public.product_downloads(product_id,sort_order);
create index if not exists downloads_user_id_idx on public.downloads(user_id);
create index if not exists downloads_product_id_idx on public.downloads(product_id);
create index if not exists downloads_order_id_idx on public.downloads(order_id);
create unique index if not exists downloads_user_product_order_uidx on public.downloads(user_id,product_id,order_id) where product_id is not null and order_id is not null;
create index if not exists notifications_user_id_idx on public.notifications(user_id);
create index if not exists notifications_category_id_idx on public.notifications(category_id);
create index if not exists wishlist_user_idx on public.wishlist_items(user_id);
create index if not exists wishlist_items_product_id_idx on public.wishlist_items(product_id);
create index if not exists whatsapp_campaigns_category_id_idx on public.whatsapp_campaigns(category_id);
create index if not exists whatsapp_campaigns_created_by_idx on public.whatsapp_campaigns(created_by);
create index if not exists site_settings_updated_by_idx on public.site_settings(updated_by);

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,email,full_name,whatsapp_number,role)
  values(new.id,coalesce(new.email,''),coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'whatsapp',new.raw_user_meta_data->>'whatsapp_number'),
    case when lower(coalesce(new.email,''))='editmarketpronew@gmail.com' then 'admin' else 'customer' end)
  on conflict(id) do update set email=excluded.email,
    full_name=coalesce(excluded.full_name,public.profiles.full_name),
    whatsapp_number=coalesce(excluded.whatsapp_number,public.profiles.whatsapp_number),
    role=case when lower(excluded.email)='editmarketpronew@gmail.com' then 'admin'
      else 'customer' end;
  return new;
end; $$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles p join auth.users u on u.id=p.id
    where p.id=(select auth.uid()) and p.role='admin'
      and lower(coalesce(p.email,''))='editmarketpronew@gmail.com' and u.email_confirmed_at is not null);
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

do $$ declare t text; begin
  foreach t in array array['categories','orders','plans','product_delivery','products','profiles','site_settings','subscriptions'] loop
    execute format('drop trigger if exists set_updated_at on public.%I',t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function private.set_updated_at()',t);
  end loop;
end $$;

create or replace function public.create_pending_order(p_product_slug text,p_currency text,p_provider text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid := (select auth.uid()); v_product public.products%rowtype; v_amount numeric(14,2); v_order_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_provider not in ('stripe','papi') then raise exception 'Unsupported payment provider'; end if;
  if (p_provider='stripe' and p_currency<>'EUR') or (p_provider='papi' and p_currency<>'MGA') then raise exception 'Currency does not match payment provider'; end if;
  select * into v_product from public.products where slug=p_product_slug and status='published' limit 1;
  if not found then raise exception 'Product not found'; end if;
  v_amount:=case when p_currency='MGA' then v_product.price_mga else v_product.price_eur end;
  if v_amount<=0 then raise exception 'Product price is not configured'; end if;
  insert into public.orders(user_id,status,currency,subtotal,total,customer_email,customer_whatsapp)
  select v_user_id,'pending',p_currency,v_amount,v_amount,u.email,p.whatsapp_number
  from auth.users u left join public.profiles p on p.id=u.id where u.id=v_user_id returning id into v_order_id;
  insert into public.order_items(order_id,product_id,product_title,product_thumbnail_url,quantity,unit_price,currency)
  values(v_order_id,v_product.id,v_product.title,coalesce(v_product.thumbnail_url,v_product.preview_image_url),1,v_amount,p_currency);
  insert into public.payments(order_id,provider,status,amount,currency) values(v_order_id,p_provider,'pending',v_amount,p_currency);
  return v_order_id;
end; $$;

create or replace function public.get_owned_product_download(p_download_id uuid)
returns table(label text,external_url text,storage_path text) language sql stable security definer set search_path = '' as $$
  select d.label,d.external_url,d.storage_path from public.product_downloads d
  join public.order_items oi on oi.product_id=d.product_id join public.orders o on o.id=oi.order_id
  where d.id=p_download_id and d.is_active=true and o.user_id=(select auth.uid()) and o.status='paid' limit 1;
$$;

create or replace function public.list_owned_product_downloads()
returns table(download_id uuid,product_id uuid,product_title text,label text,order_id uuid,order_created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select d.id,p.id,p.title,d.label,o.id,o.created_at from public.product_downloads d
  join public.products p on p.id=d.product_id join public.order_items oi on oi.product_id=p.id
  join public.orders o on o.id=oi.order_id where d.is_active=true and o.user_id=(select auth.uid()) and o.status='paid'
  order by o.created_at desc,d.sort_order asc;
$$;

create or replace function public.record_product_download(p_download_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid := (select auth.uid()); v_product_id uuid; v_order_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  select d.product_id,o.id into v_product_id,v_order_id from public.product_downloads d
  join public.order_items oi on oi.product_id=d.product_id join public.orders o on o.id=oi.order_id
  where d.id=p_download_id and d.is_active=true and o.user_id=v_user_id and o.status='paid' limit 1;
  if v_product_id is null or v_order_id is null then raise exception 'Paid product access required'; end if;
  insert into public.downloads(user_id,product_id,order_id,download_count,last_downloaded_at)
  values(v_user_id,v_product_id,v_order_id,1,now())
  on conflict(user_id,product_id,order_id) where product_id is not null and order_id is not null
  do update set download_count=public.downloads.download_count+1,last_downloaded_at=now();
  return true;
end; $$;

create or replace function public.get_whatsapp_recipients(p_category_id uuid default null)
returns table(user_id uuid,full_name text,whatsapp_number text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select private.is_admin()) then raise exception 'Administrator access required'; end if;
  return query select distinct p.id,p.full_name,p.whatsapp_number from public.profiles p
  where p.whatsapp_number is not null and length(trim(p.whatsapp_number))>5
    and (p_category_id is null or exists(select 1 from public.orders o join public.order_items oi on oi.order_id=o.id
      join public.products pr on pr.id=oi.product_id where o.user_id=p.id and o.status='paid' and pr.category_id=p_category_id))
  order by p.full_name nulls last;
end; $$;

create or replace function public.admin_send_in_app_notification(p_title text,p_message text,p_category_id uuid default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if not (select private.is_admin()) then raise exception 'Administrator access required'; end if;
  if length(trim(coalesce(p_title,'')))=0 or length(trim(coalesce(p_message,'')))=0 then raise exception 'Title and message are required'; end if;
  insert into public.notifications(user_id,channel,category_id,title,message,status)
  select distinct p.id,'in_app',p_category_id,trim(p_title),trim(p_message),'queued' from public.profiles p
  where p.role='customer' and (p_category_id is null or exists(select 1 from public.orders o
    join public.order_items oi on oi.order_id=o.id join public.products pr on pr.id=oi.product_id
    where o.user_id=p.id and o.status='paid' and pr.category_id=p_category_id));
  get diagnostics v_count=row_count; return v_count;
end; $$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.plans enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.membership_payment_attempts enable row level security;
alter table public.product_downloads enable row level security;
alter table public.product_delivery enable row level security;
alter table public.downloads enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.notifications enable row level security;
alter table public.site_settings enable row level security;
alter table public.whatsapp_campaigns enable row level security;
alter table public.papi_payment_tokens enable row level security;

create policy profiles_read_own_or_admin on public.profiles for select to authenticated using (id=(select auth.uid()) or (select private.is_admin()));
create policy profiles_update_own_or_admin on public.profiles for update to authenticated using (id=(select auth.uid()) or (select private.is_admin())) with check (id=(select auth.uid()) or (select private.is_admin()));
create policy categories_active_public_read on public.categories for select to anon,authenticated using (is_active=true or (select private.is_admin()));
create policy categories_admin_insert on public.categories for insert to authenticated with check ((select private.is_admin()));
create policy categories_admin_update on public.categories for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy categories_admin_delete on public.categories for delete to authenticated using ((select private.is_admin()));
create policy products_published_public_read on public.products for select to anon,authenticated using (status='published' or (select private.is_admin()));
create policy products_admin_insert on public.products for insert to authenticated with check ((select private.is_admin()));
create policy products_admin_update on public.products for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy products_admin_delete on public.products for delete to authenticated using ((select private.is_admin()));
create policy plans_active_public_read on public.plans for select to anon,authenticated using (is_active=true or (select private.is_admin()));
create policy plans_admin_insert on public.plans for insert to authenticated with check ((select private.is_admin()));
create policy plans_admin_update on public.plans for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy plans_admin_delete on public.plans for delete to authenticated using ((select private.is_admin()));
create policy orders_read_own_or_admin on public.orders for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy orders_create_own_pending on public.orders for insert to authenticated with check (user_id=(select auth.uid()) and status='pending');
create policy orders_admin_update on public.orders for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy order_items_read_own_or_admin on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id=order_items.order_id and (o.user_id=(select auth.uid()) or (select private.is_admin()))));
create policy payments_read_own_or_admin on public.payments for select to authenticated using (exists(select 1 from public.orders o where o.id=payments.order_id and (o.user_id=(select auth.uid()) or (select private.is_admin()))));
create policy subscriptions_read_own_or_admin on public.subscriptions for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy subscriptions_admin_insert on public.subscriptions for insert to authenticated with check ((select private.is_admin()));
create policy subscriptions_admin_update on public.subscriptions for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy subscriptions_admin_delete on public.subscriptions for delete to authenticated using ((select private.is_admin()));
create policy downloads_read_own_or_admin on public.downloads for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy wishlist_manage_own on public.wishlist_items for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy notifications_read_own_or_admin on public.notifications for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy notifications_admin_delete on public.notifications for delete to authenticated using ((select private.is_admin()));
create policy site_settings_public_storefront_read on public.site_settings for select to anon,authenticated using (key='storefront' or (select private.is_admin()));
create policy site_settings_admin_insert on public.site_settings for insert to authenticated with check ((select private.is_admin()));
create policy site_settings_admin_update on public.site_settings for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy site_settings_admin_delete on public.site_settings for delete to authenticated using ((select private.is_admin()));
create policy whatsapp_campaigns_admin_only on public.whatsapp_campaigns for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy product_downloads_admin_only on public.product_downloads for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy product_delivery_admin_only on public.product_delivery for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy papi_tokens_deny_client_access on public.papi_payment_tokens for all to anon,authenticated using (false) with check (false);

revoke all on public.membership_payment_attempts from anon,authenticated;
revoke all on public.papi_payment_tokens from anon,authenticated;
grant select on public.membership_payment_attempts to authenticated;
-- No client SELECT policy is defined for membership_payment_attempts; keep it server-only.
revoke all on public.membership_payment_attempts from authenticated;

grant execute on function public.create_pending_order(text,text,text) to authenticated;
grant execute on function public.get_owned_product_download(uuid) to authenticated;
grant execute on function public.list_owned_product_downloads() to authenticated;
grant execute on function public.record_product_download(uuid) to authenticated;
grant execute on function public.get_whatsapp_recipients(uuid) to authenticated;
grant execute on function public.admin_send_in_app_notification(text,text,uuid) to authenticated;
grant usage on schema private to anon,authenticated;
grant execute on function private.is_admin() to anon,authenticated;

insert into public.plans(code,name,description,price_eur,price_mga,billing_interval,features,is_active,sort_order)
values
 ('free','Free','A place to start exploring',0,0,'monthly','["Browse public products","Save your favorites","Build your library"]'::jsonb,true,0),
 ('pro','Pro','Monthly creative access',20,0,'monthly','["Member product access","Personal library","New releases"]'::jsonb,true,1),
 ('pro_plus','Pro+','More room to create',60,0,'monthly','["Everything in Pro","Expanded collections","Priority updates"]'::jsonb,true,2),
 ('elite','Elite','The complete experience',240,0,'monthly','["Full premium experience","Curated bundles","Member updates"]'::jsonb,true,3)
on conflict(code) do nothing;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
  ('product-files','product-files',false,1073741824,null),
  ('site-media','site-media',true,26214400,array[
    'image/jpeg','image/png','image/webp','image/gif','image/svg+xml',
    'video/mp4','video/webm','font/ttf','font/otf','font/woff','font/woff2',
    'application/font-sfnt','application/vnd.ms-opentype','application/font-woff',
    'application/font-woff2','application/octet-stream'
  ])
on conflict(id) do nothing;

create policy product_files_admin_read on storage.objects for select to authenticated using (bucket_id='product-files' and (select private.is_admin()));
create policy product_files_admin_insert on storage.objects for insert to authenticated with check (bucket_id='product-files' and (select private.is_admin()));
create policy product_files_admin_update on storage.objects for update to authenticated using (bucket_id='product-files' and (select private.is_admin())) with check (bucket_id='product-files' and (select private.is_admin()));
create policy product_files_admin_delete on storage.objects for delete to authenticated using (bucket_id='product-files' and (select private.is_admin()));
create policy product_files_paid_customer_read on storage.objects for select to authenticated using (
  bucket_id='product-files' and exists (
    select 1 from public.product_downloads d join public.order_items oi on oi.product_id=d.product_id
    join public.orders o on o.id=oi.order_id
    where d.storage_path=objects.name and d.is_active=true and o.user_id=(select auth.uid()) and o.status='paid'
  )
);
create policy site_media_admin_insert on storage.objects for insert to authenticated with check (bucket_id='site-media' and (select private.is_admin()));
create policy site_media_admin_update on storage.objects for update to authenticated using (bucket_id='site-media' and (select private.is_admin())) with check (bucket_id='site-media' and (select private.is_admin()));
create policy site_media_admin_delete on storage.objects for delete to authenticated using (bucket_id='site-media' and (select private.is_admin()));

-- Public asset URLs work through the public bucket endpoint; no storage.objects
-- SELECT policy is created, so anonymous users cannot list the bucket contents.


-- Membership-gated product access (same logic as the live migration).
alter table public.products add column if not exists required_plan_code text;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.products'::regclass and conname='products_required_plan_code_check') then
    alter table public.products add constraint products_required_plan_code_check
      check (required_plan_code is null or required_plan_code in ('pro','pro_plus','elite'));
  end if;
end $$;

create or replace function public.get_owned_product_download(p_download_id uuid)
returns table(label text, external_url text, storage_path text)
language sql stable security definer set search_path = '' as $$
  select d.label,d.external_url,d.storage_path
  from public.product_downloads d join public.products p on p.id=d.product_id
  where d.id=p_download_id and d.is_active=true and (
    (p.required_plan_code is null and exists (
      select 1 from public.order_items oi join public.orders o on o.id=oi.order_id
      where oi.product_id=p.id and o.user_id=(select auth.uid()) and o.status='paid'
    ))
    or
    (p.required_plan_code is not null and exists (
      select 1 from public.subscriptions s join public.plans mp on mp.id=s.plan_id
      where s.user_id=(select auth.uid()) and s.status='active'
        and (s.expires_at is null or s.expires_at>now())
        and case mp.code when 'elite' then 3 when 'pro_plus' then 2 when 'pro' then 1 else 0 end
          >= case p.required_plan_code when 'elite' then 3 when 'pro_plus' then 2 when 'pro' then 1 else 99 end
    ))
  ) limit 1;
$$;

create or replace function public.list_owned_product_downloads()
returns table(download_id uuid,product_id uuid,product_title text,label text,order_id uuid,order_created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select d.id,p.id,p.title,d.label,owned_order.id,owned_order.created_at
  from public.product_downloads d join public.products p on p.id=d.product_id
  left join lateral (
    select o.id,o.created_at from public.order_items oi join public.orders o on o.id=oi.order_id
    where oi.product_id=p.id and o.user_id=(select auth.uid()) and o.status='paid'
    order by o.created_at desc limit 1
  ) owned_order on true
  where d.is_active=true and (
    (p.required_plan_code is null and owned_order.id is not null)
    or
    (p.required_plan_code is not null and exists (
      select 1 from public.subscriptions s join public.plans mp on mp.id=s.plan_id
      where s.user_id=(select auth.uid()) and s.status='active'
        and (s.expires_at is null or s.expires_at>now())
        and case mp.code when 'elite' then 3 when 'pro_plus' then 2 when 'pro' then 1 else 0 end
          >= case p.required_plan_code when 'elite' then 3 when 'pro_plus' then 2 when 'pro' then 1 else 99 end
    ))
  )
  order by coalesce(owned_order.created_at,d.created_at) desc,d.sort_order asc;
$$;

create or replace function public.record_product_download(p_download_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid:=(select auth.uid()); v_product_id uuid; v_order_id uuid; v_required_plan text; v_has_membership boolean:=false;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  select d.product_id,p.required_plan_code into v_product_id,v_required_plan
  from public.product_downloads d join public.products p on p.id=d.product_id
  where d.id=p_download_id and d.is_active=true;
  if v_product_id is null then raise exception 'Download not found'; end if;
  select o.id into v_order_id from public.order_items oi join public.orders o on o.id=oi.order_id
  where oi.product_id=v_product_id and o.user_id=v_user_id and o.status='paid'
  order by o.created_at desc limit 1;
  if v_required_plan is not null then
    select exists(select 1 from public.subscriptions s join public.plans mp on mp.id=s.plan_id
      where s.user_id=v_user_id and s.status='active' and (s.expires_at is null or s.expires_at>now())
      and case mp.code when 'elite' then 3 when 'pro_plus' then 2 when 'pro' then 1 else 0 end
        >= case v_required_plan when 'elite' then 3 when 'pro_plus' then 2 when 'pro' then 1 else 99 end)
    into v_has_membership;
    if not v_has_membership then raise exception 'An active eligible membership is required'; end if;
  elsif v_order_id is null then raise exception 'Paid product access required';
  end if;
  insert into public.downloads(user_id,product_id,order_id,download_count,last_downloaded_at)
  values(v_user_id,v_product_id,v_order_id,1,now())
  on conflict(user_id,product_id,order_id) where product_id is not null and order_id is not null
  do update set download_count=public.downloads.download_count+1,last_downloaded_at=now();
  return true;
end; $$;

grant execute on function public.get_owned_product_download(uuid) to authenticated;
grant execute on function public.list_owned_product_downloads() to authenticated;
grant execute on function public.record_product_download(uuid) to authenticated;


-- Membership access to private product files.
drop policy if exists product_files_paid_customer_read on storage.objects;
create policy product_files_paid_customer_read on storage.objects
for select to authenticated
using (
  bucket_id='product-files'
  and exists (
    select 1 from public.product_downloads d
    join public.products p on p.id=d.product_id
    where d.storage_path=objects.name and d.is_active=true
      and (
        (p.required_plan_code is null and exists (
          select 1 from public.order_items oi join public.orders o on o.id=oi.order_id
          where oi.product_id=p.id and o.user_id=(select auth.uid()) and o.status='paid'
        ))
        or
        (p.required_plan_code is not null and exists (
          select 1 from public.subscriptions s join public.plans mp on mp.id=s.plan_id
          where s.user_id=(select auth.uid()) and s.status='active'
            and (s.expires_at is null or s.expires_at>now())
            and case mp.code when 'elite' then 3 when 'pro_plus' then 2 when 'pro' then 1 else 0 end
              >= case p.required_plan_code when 'elite' then 3 when 'pro_plus' then 2 when 'pro' then 1 else 99 end
        ))
      )
  )
);


-- Explicit Data API grants; RLS above remains the row-level authorization layer.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.plans, public.site_settings to anon, authenticated;
grant select, insert, update, delete on public.categories, public.products, public.plans to authenticated;
grant select on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, whatsapp_number) on public.profiles to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select on public.order_items, public.payments, public.subscriptions, public.downloads, public.notifications to authenticated;
grant insert, update, delete on public.subscriptions to authenticated;
grant select, insert, update, delete on public.product_downloads, public.product_delivery, public.whatsapp_campaigns to authenticated;
grant select, insert, delete on public.wishlist_items to authenticated;
grant insert, update, delete on public.site_settings to authenticated;

revoke all on function public.create_pending_order(text,text,text) from public, anon;
revoke all on function public.get_owned_product_download(uuid) from public, anon;
revoke all on function public.list_owned_product_downloads() from public, anon;
revoke all on function public.record_product_download(uuid) from public, anon;
revoke all on function public.get_whatsapp_recipients(uuid) from public, anon;
revoke all on function public.admin_send_in_app_notification(text,text,uuid) from public, anon;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function public.create_pending_order(text,text,text) to authenticated;
grant execute on function public.get_owned_product_download(uuid) to authenticated;
grant execute on function public.list_owned_product_downloads() to authenticated;
grant execute on function public.record_product_download(uuid) to authenticated;
grant execute on function public.get_whatsapp_recipients(uuid) to authenticated;
grant execute on function public.admin_send_in_app_notification(text,text,uuid) to authenticated;


-- Prevent one-off checkout for membership-only products.
create or replace function public.create_pending_order(p_product_slug text,p_currency text,p_provider text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := (select auth.uid());
  v_product public.products%rowtype;
  v_amount numeric(14,2);
  v_order_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_provider not in ('stripe','papi') then raise exception 'Unsupported payment provider'; end if;
  if (p_provider='stripe' and p_currency<>'EUR') or (p_provider='papi' and p_currency<>'MGA') then
    raise exception 'Currency does not match payment provider';
  end if;
  select * into v_product from public.products where slug=p_product_slug and status='published' limit 1;
  if not found then raise exception 'Product not found'; end if;
  if v_product.required_plan_code is not null then
    raise exception 'This product is available through an eligible membership, not a one-time purchase';
  end if;
  v_amount:=case when p_currency='MGA' then v_product.price_mga else v_product.price_eur end;
  if v_amount<=0 then raise exception 'Product price is not configured'; end if;
  insert into public.orders(user_id,status,currency,subtotal,total,customer_email,customer_whatsapp)
  select v_user_id,'pending',p_currency,v_amount,v_amount,u.email,p.whatsapp_number
  from auth.users u left join public.profiles p on p.id=u.id where u.id=v_user_id returning id into v_order_id;
  insert into public.order_items(order_id,product_id,product_title,product_thumbnail_url,quantity,unit_price,currency)
  values(v_order_id,v_product.id,v_product.title,coalesce(v_product.thumbnail_url,v_product.preview_image_url),1,v_amount,p_currency);
  insert into public.payments(order_id,provider,status,amount,currency) values(v_order_id,p_provider,'pending',v_amount,p_currency);
  return v_order_id;
end; $$;
grant execute on function public.create_pending_order(text,text,text) to authenticated;
