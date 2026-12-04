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
