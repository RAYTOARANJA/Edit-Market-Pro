-- Automatically create a customer profile for every new Supabase Auth user.
-- Only the verified administrator email receives the admin role.
-- Customer profile updates are restricted to contact fields.

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    whatsapp_number,
    role
  )
  values (
    new.id,
    new.email,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    coalesce(
      nullif(trim(coalesce(new.raw_user_meta_data ->> 'whatsapp', '')), ''),
      nullif(trim(coalesce(new.raw_user_meta_data ->> 'whatsapp_number', '')), '')
    ),
    case
      when lower(coalesce(new.email, '')) = 'editmarketpronew@gmail.com' then 'admin'
      else 'customer'
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.id = (select auth.uid())
      and p.role = 'admin'
      and lower(coalesce(p.email, '')) = 'editmarketpronew@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

grant update (full_name, whatsapp_number) on table public.profiles to authenticated;
