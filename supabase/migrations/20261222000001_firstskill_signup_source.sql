-- FirstSkill parents get a row in user_profiles only. Counsellors get one in counseller_profiles only.
-- handle_new_user() makes that row at signup from raw_user_meta_data ->> 'signup_source'. This file doesn't change it.
-- Safe to run more than once. It deletes no rows.

begin;

-- 1. An earlier version of 20261221000000_user_profiles.sql added this trigger. It made a user_profiles row
--    for every new account, counsellors included, and again whenever an account's details changed.
drop trigger if exists sync_user_profile on auth.users;
drop function if exists public.sync_user_profile();

-- 2. When someone changes their login email, the copy in their user_profiles row follows. It never makes a row.
create or replace function public.sync_user_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.user_profiles set email = new.email where id = new.id and email is distinct from new.email;
  return new;
exception when others then
  -- This must never stop someone logging in. Look for it in the Postgres logs.
  raise warning 'sync_user_profile_email failed for %: %', new.id, sqlerrm;
  return new;
end;
$$;
revoke execute on function public.sync_user_profile_email() from public, anon, authenticated;

drop trigger if exists sync_user_profile_email on auth.users;
create trigger sync_user_profile_email
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_user_profile_email();

-- 3. Google can't send signup_source, so handle_new_user() makes no row for someone who signs up with Google.
--    The FirstSkill website calls this after a login that has no user_profiles row. It marks the account
--    signup_source "firstskill" and makes the row, unless the account is a counsellor's. Returns whether it did.
create or replace function public.ensure_firstskill_profile()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  account auth.users%rowtype;
begin
  select * into account from auth.users where id = uid;
  if not found then
    return false;
  end if;
  if coalesce(account.raw_user_meta_data ->> 'signup_source', 'firstskill') <> 'firstskill'
     or exists (select 1 from public.counseller_profiles where user_id = uid) then
    return false;
  end if;

  if account.raw_user_meta_data ->> 'signup_source' is null then
    begin
      update auth.users
      set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"signup_source": "firstskill"}'::jsonb
      where id = uid;
    exception when others then
      -- The profile matters more than the mark, so carry on without it.
      raise warning 'ensure_firstskill_profile could not mark %: %', uid, sqlerrm;
    end;
  end if;

  insert into public.user_profiles (id, full_name, email, avatar_url)
  values (
    uid,
    coalesce(nullif(account.raw_user_meta_data ->> 'full_name', ''), account.raw_user_meta_data ->> 'name'),
    account.email,
    coalesce(account.raw_user_meta_data ->> 'avatar_url', account.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return true;
end;
$$;
revoke execute on function public.ensure_firstskill_profile() from public, anon;
grant execute on function public.ensure_firstskill_profile() to authenticated;

commit;

-- Let the API see the new function straight away.
notify pgrst, 'reload schema';
