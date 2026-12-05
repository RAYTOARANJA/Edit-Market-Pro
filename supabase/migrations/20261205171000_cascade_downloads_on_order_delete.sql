-- Remove download audit rows together with their parent order.
-- The pending-order cleanup only deletes unpaid orders older than seven days.
alter table public.downloads
  drop constraint if exists downloads_order_id_fkey;

alter table public.downloads
  add constraint downloads_order_id_fkey
  foreign key (order_id)
  references public.orders(id)
  on delete cascade;
