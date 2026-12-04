-- Cover foreign-key lookups used by customer dashboards, admin reporting and download authorization.
create index if not exists downloads_order_id_idx on public.downloads(order_id);
create index if not exists downloads_product_id_idx on public.downloads(product_id);
create index if not exists notifications_category_id_idx on public.notifications(category_id);
create index if not exists order_items_product_id_idx on public.order_items(product_id);
create index if not exists products_created_by_idx on public.products(created_by);
create index if not exists site_settings_updated_by_idx on public.site_settings(updated_by);
create index if not exists subscriptions_plan_id_idx on public.subscriptions(plan_id);
create index if not exists whatsapp_campaigns_category_id_idx on public.whatsapp_campaigns(category_id);
create index if not exists whatsapp_campaigns_created_by_idx on public.whatsapp_campaigns(created_by);
create index if not exists wishlist_items_product_id_idx on public.wishlist_items(product_id);
