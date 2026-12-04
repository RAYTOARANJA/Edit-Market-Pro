drop policy if exists site_settings_public_storefront_read on public.site_settings;
create policy site_settings_public_storefront_read on public.site_settings
  for select to anon, authenticated
  using (key = 'storefront' or (select private.is_admin()));
