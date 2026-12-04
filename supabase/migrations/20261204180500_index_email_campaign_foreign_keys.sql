create index if not exists email_campaign_recipients_user_id_idx on public.email_campaign_recipients(user_id);
create index if not exists email_campaigns_created_by_idx on public.email_campaigns(created_by);
