alter table public.profiles
  add column if not exists marketing_email_opt_in boolean not null default false,
  add column if not exists marketing_email_opt_in_at timestamptz;

create table if not exists public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  html_content text not null,
  text_content text,
  audience_type text not null default 'all' check (audience_type in ('all','plan','selected')),
  plan_code text check (plan_code is null or plan_code in ('free','pro','pro_plus','elite')),
  selected_user_ids uuid[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','sending','sent','partial','failed')),
  total_recipients integer not null default 0,
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.email_campaign_recipients (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.email_campaigns(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  recipient_name text,
  status text not null default 'queued' check (status in ('queued','sent','failed')),
  brevo_message_id text,
  error_message text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique(campaign_id,email)
);

create index if not exists email_campaigns_created_at_idx on public.email_campaigns(created_at desc);
create index if not exists email_campaign_recipients_campaign_status_idx on public.email_campaign_recipients(campaign_id,status);

alter table public.email_campaigns enable row level security;
alter table public.email_campaign_recipients enable row level security;

drop policy if exists "Admins manage email campaigns" on public.email_campaigns;
create policy "Admins manage email campaigns" on public.email_campaigns
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "Admins manage email campaign recipients" on public.email_campaign_recipients;
create policy "Admins manage email campaign recipients" on public.email_campaign_recipients
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

revoke all on public.email_campaigns from anon;
revoke all on public.email_campaign_recipients from anon;
grant select, insert, update, delete on public.email_campaigns to authenticated;
grant select, insert, update, delete on public.email_campaign_recipients to authenticated;
