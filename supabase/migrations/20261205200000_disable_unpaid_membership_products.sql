-- Disable membership-gated product publication until subscription billing is implemented.
update public.products
set status='draft', updated_at=now()
where status='published' and required_plan_code is not null;

create or replace function public.prevent_unavailable_membership_product_publication()
returns trigger
language plpgsql
set search_path=''
as $function$
begin
  if new.status='published' and new.required_plan_code is not null then
    raise exception 'Membership-gated products cannot be published until membership payments are implemented.';
  end if;
  return new;
end;
$function$;

drop trigger if exists prevent_unavailable_membership_product_publication on public.products;
create trigger prevent_unavailable_membership_product_publication
before insert or update of status, required_plan_code on public.products
for each row execute function public.prevent_unavailable_membership_product_publication();
