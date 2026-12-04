-- Reuse the pre-existing subscriptions table as the single membership source of truth.
alter table public.subscriptions
  add column if not exists checkout_reference text,
  add column if not exists provider_customer_id text,
  add column if not exists cancel_at_period_end boolean not null default false;

create unique index if not exists subscriptions_checkout_reference_uidx
  on public.subscriptions(checkout_reference)
  where checkout_reference is not null;

alter table public.membership_payment_attempts
  drop constraint if exists membership_payment_attempts_membership_subscription_id_fkey;

alter table public.membership_payment_attempts
  add constraint membership_payment_attempts_membership_subscription_id_fkey
  foreign key (membership_subscription_id) references public.subscriptions(id) on delete set null;

drop table if exists public.membership_subscriptions;
