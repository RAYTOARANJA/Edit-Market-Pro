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
