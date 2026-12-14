-- 0012 (applied to the Mumbai project): admins carried over from the previous
-- Sydney project are granted admin on their first sign-up here.
create table if not exists pending_admins (email citext primary key);
alter table pending_admins enable row level security;
revoke all on pending_admins from anon, authenticated;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare v_admin boolean;
begin
  delete from pending_admins where email = new.email returning true into v_admin;
  insert into public.profiles (id, email, full_name, is_admin)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), coalesce(v_admin, false))
  on conflict (id) do nothing;
  return new;
end; $$;
revoke execute on function handle_new_user() from public, anon, authenticated;
