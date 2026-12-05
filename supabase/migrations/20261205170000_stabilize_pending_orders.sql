-- Reuse recent pending product orders and automatically purge pending orders older than 7 days.
-- The purge also runs on each checkout attempt; pg_cron provides the daily cleanup.

create or replace function public.create_pending_order(
  p_product_slug text,
  p_currency text,
  p_provider text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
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

  perform pg_advisory_xact_lock(hashtext(v_user_id::text), hashtext(p_product_slug || ':' || p_provider));

  delete from public.orders o
  where o.status = 'pending'
    and o.created_at < now() - interval '7 days'
    and not exists (
      select 1 from public.payments pay
      where pay.order_id = o.id and pay.status = 'succeeded'
    );

  select * into v_product from public.products
  where slug=p_product_slug and status='published' limit 1;
  if not found then raise exception 'Product not found'; end if;
  if v_product.required_plan_code is not null then
    raise exception 'This product is available through an eligible membership, not a one-time purchase';
  end if;

  select o.id into v_order_id
  from public.orders o
  join public.order_items oi on oi.order_id = o.id
  join public.payments pay on pay.order_id = o.id
  where o.user_id = v_user_id
    and o.status = 'pending'
    and o.created_at >= now() - interval '7 days'
    and oi.product_id = v_product.id
    and pay.provider = p_provider
    and pay.status = 'pending'
  order by o.created_at desc
  limit 1;

  if v_order_id is not null then
    return v_order_id;
  end if;

  v_amount := case when p_currency='MGA' then v_product.price_mga else v_product.price_eur end;
  if v_amount<=0 then raise exception 'Product price is not configured'; end if;

  insert into public.orders(user_id,status,currency,subtotal,total,customer_email,customer_whatsapp)
  select v_user_id,'pending',p_currency,v_amount,v_amount,u.email,p.whatsapp_number
  from auth.users u left join public.profiles p on p.id=u.id
  where u.id=v_user_id returning id into v_order_id;

  insert into public.order_items(order_id,product_id,product_title,product_thumbnail_url,quantity,unit_price,currency)
  values(v_order_id,v_product.id,v_product.title,coalesce(v_product.thumbnail_url,v_product.preview_image_url),1,v_amount,p_currency);

  insert into public.payments(order_id,provider,status,amount,currency)
  values(v_order_id,p_provider,'pending',v_amount,p_currency);

  return v_order_id;
end;
$function$;

create or replace function public.purge_expired_pending_orders()
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_deleted bigint;
begin
  delete from public.orders o
  where o.status = 'pending'
    and o.created_at < now() - interval '7 days'
    and not exists (
      select 1 from public.payments pay
      where pay.order_id = o.id and pay.status = 'succeeded'
    );
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$function$;

revoke all on function public.purge_expired_pending_orders() from public, anon, authenticated;
grant execute on function public.purge_expired_pending_orders() to service_role;

create extension if not exists pg_cron with schema pg_catalog;

do $schedule$
begin
  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'purge-expired-pending-orders';

  perform cron.schedule(
    'purge-expired-pending-orders',
    '15 3 * * *',
    'select public.purge_expired_pending_orders();'
  );
end;
$schedule$;
