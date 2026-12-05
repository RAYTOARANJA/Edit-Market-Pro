-- A purged order must not leave an orphaned download record.
-- The seven-day purge only targets pending orders; paid orders are not selected.
alter table public.downloads
  drop constraint if exists downloads_order_id_fkey;

alter table public.downloads
  add constraint downloads_order_id_fkey
  foreign key (order_id)
  references public.orders(id)
  on delete cascade;
