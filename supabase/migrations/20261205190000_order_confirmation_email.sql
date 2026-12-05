-- Track transactional order confirmation emails to avoid duplicate sends on webhook retries.
alter table public.orders
  add column if not exists confirmation_email_sent_at timestamptz;
