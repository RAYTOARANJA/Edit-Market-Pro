-- Replace broad ALL policies with command-specific administrator policies.
-- Keep public reads for active catalog rows and restrict public settings to storefront only.

drop policy if exists categories_admin_manage on public.categories;
create policy categories_admin_insert on public.categories
  for insert to authenticated with check ((select private.is_admin()));
create policy categories_admin_update on public.categories
  for update to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy categories_admin_delete on public.categories
  for delete to authenticated using ((select private.is_admin()));

drop policy if exists plans_admin_manage on public.plans;
create policy plans_admin_insert on public.plans
  for insert to authenticated with check ((select private.is_admin()));
create policy plans_admin_update on public.plans
  for update to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy plans_admin_delete on public.plans
  for delete to authenticated using ((select private.is_admin()));

drop policy if exists products_admin_manage on public.products;
create policy products_admin_insert on public.products
  for insert to authenticated with check ((select private.is_admin()));
create policy products_admin_update on public.products
  for update to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy products_admin_delete on public.products
  for delete to authenticated using ((select private.is_admin()));

drop policy if exists notifications_admin_manage on public.notifications;
create policy notifications_admin_delete on public.notifications
  for delete to authenticated using ((select private.is_admin()));

drop policy if exists subscriptions_admin_manage on public.subscriptions;
create policy subscriptions_admin_insert on public.subscriptions
  for insert to authenticated with check ((select private.is_admin()));
create policy subscriptions_admin_update on public.subscriptions
  for update to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy subscriptions_admin_delete on public.subscriptions
  for delete to authenticated using ((select private.is_admin()));

drop policy if exists site_settings_admin_manage on public.site_settings;
drop policy if exists site_settings_public_read on public.site_settings;
create policy site_settings_public_storefront_read on public.site_settings
  for select to anon, authenticated using (key = 'storefront');
create policy site_settings_admin_insert on public.site_settings
  for insert to authenticated with check ((select private.is_admin()));
create policy site_settings_admin_update on public.site_settings
  for update to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy site_settings_admin_delete on public.site_settings
  for delete to authenticated using ((select private.is_admin()));
