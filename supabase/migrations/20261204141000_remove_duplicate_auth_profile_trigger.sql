-- Remove the redundant profile trigger; the original handle_new_user trigger
-- already creates profiles and assigns the administrator role after email verification.

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists private.handle_new_auth_user();
