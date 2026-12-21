-- One profile per Supabase Auth user, kept in step with auth.users.
-- Safe to run more than once, and on a database that already has user_profiles:
-- it only adds missing columns and never writes to others, such as credits or subscription.
-- On an existing table it replaces browser write access with the columns listed in part 3.
-- It expects the primary key to be "id", equal to auth.users.id. If yours is "user_id", stop and adapt it first.

begin;

-- 1. Table
create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade
);
alter table public.user_profiles
  add column if not exists full_name text,
  add column if not exists email text,
  add column if not exists avatar_url text,
  add column if not exists relationship text,
  add column if not exists mobile text,
  add column if not exists second_parent jsonb,
  add column if not exists created_at timestamptz not null default now();

-- 2. Sync. The primary key makes a second profile impossible, so a repeat updates the first.
-- A name the parent has edited is kept. Email and photo follow the login.
create or replace function public.sync_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profiles as p (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do update set
    full_name = coalesce(nullif(p.full_name, ''), excluded.full_name),
    email = excluded.email,
    avatar_url = coalesce(excluded.avatar_url, p.avatar_url);
  return new;
exception when others then
  -- A profile problem must not stop someone signing up or logging in. Look for this in the Postgres logs.
  raise warning 'sync_user_profile failed for %: %', new.id, sqlerrm;
  return new;
end;
$$;
revoke execute on function public.sync_user_profile() from public, anon, authenticated;

-- Triggers run in name order. This one follows "on_auth_user_created", the usual name for an existing profile trigger.
drop trigger if exists sync_user_profile on auth.users;
create trigger sync_user_profile
  after insert or update of email, raw_user_meta_data on auth.users
  for each row execute function public.sync_user_profile();

-- People who signed up before this migration
insert into public.user_profiles as p (id, full_name, email, avatar_url)
select
  id,
  coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name'),
  email,
  coalesce(raw_user_meta_data ->> 'avatar_url', raw_user_meta_data ->> 'picture')
from auth.users
on conflict (id) do update set
  full_name = coalesce(nullif(p.full_name, ''), excluded.full_name),
  email = excluded.email,
  avatar_url = coalesce(excluded.avatar_url, p.avatar_url);

-- 3. Access: people read their own row and change only these columns.
-- Email changes through Supabase Auth; credits, subscription and the rest only through your backend.
alter table public.user_profiles enable row level security;
revoke all on public.user_profiles from anon, authenticated;
grant select on public.user_profiles to authenticated;
grant update (full_name, relationship, mobile, second_parent)
  on public.user_profiles to authenticated;
grant all on public.user_profiles to service_role;

drop policy if exists "Users read their own profile" on public.user_profiles;
create policy "Users read their own profile" on public.user_profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Users update their own profile" on public.user_profiles;
create policy "Users update their own profile" on public.user_profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

commit;
