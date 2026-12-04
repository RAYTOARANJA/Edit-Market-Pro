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