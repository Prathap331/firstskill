-- The FirstSkill parents' table and who may read or change it.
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

-- 2. Rows are made by handle_new_user(), which only makes one for signup_source "firstskill".
-- See 20261222000001_firstskill_signup_source.sql. This file makes none, so counsellors never get one.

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
