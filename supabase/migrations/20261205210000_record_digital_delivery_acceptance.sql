alter table public.orders
  add column if not exists digital_delivery_accepted boolean not null default false,
  add column if not exists digital_delivery_accepted_at timestamptz,
  add column if not exists digital_delivery_acceptance_text text;

alter table public.orders
  add constraint orders_digital_delivery_acceptance_consistency
  check (
    (digital_delivery_accepted = false and digital_delivery_accepted_at is null)
    or
    (digital_delivery_accepted = true and digital_delivery_accepted_at is not null and digital_delivery_acceptance_text is not null)
  );
