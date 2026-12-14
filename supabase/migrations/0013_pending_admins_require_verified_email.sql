-- 0013: only promote a pending admin once their email is verified, so nobody
-- can claim admin by signing up with an address they don't control.
create or replace function promote_pending_admin(p_id uuid, p_email text) returns void language plpgsql security definer set search_path = public as $$
declare v_admin boolean;
begin
  delete from pending_admins where email = p_email returning true into v_admin;
  if coalesce(v_admin, false) then
    update profiles set is_admin = true where id = p_id;
  end if;
end; $$;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  if new.email_confirmed_at is not null then  -- e.g. Google sign-in, already verified
    perform promote_pending_admin(new.id, new.email);
  end if;
  return new;
end; $$;

create or replace function handle_user_confirmed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    perform promote_pending_admin(new.id, new.email);
  end if;
  return new;
end; $$;

create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users
  for each row execute function handle_user_confirmed();

revoke execute on function handle_new_user() from public, anon, authenticated;
revoke execute on function promote_pending_admin(uuid, text) from public, anon, authenticated;
revoke execute on function handle_user_confirmed() from public, anon, authenticated;
