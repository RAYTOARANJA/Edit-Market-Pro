drop policy if exists papi_tokens_deny_client_access on public.papi_payment_tokens;
create policy papi_tokens_deny_client_access on public.papi_payment_tokens
for all to anon, authenticated using (false) with check (false);