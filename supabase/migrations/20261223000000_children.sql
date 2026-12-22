-- One row per child. Filled from bookings: each booking's "about" (the child's details from the booking form)
-- adds the child, or updates them if that parent already has a child of the same name. The booking is linked
-- to the child in bookings.child_id. Names are matched ignoring capitals and extra spaces.
-- Expects bookings and its RLS from 20261221000003_bookings_own_read.sql. Safe to run more than once. Deletes nothing.

begin;

-- 1. Children
create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade, -- the parent
  name text not null check (btrim(name) <> ''),
  name_key text generated always as (lower(regexp_replace(btrim(name), '\s+', ' ', 'g'))) stored,
  age integer check (age between 0 and 30),
  symptoms text[],
  duration text,
  concern_note text,
  seen_before boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name_key) -- the same parent can't have the same child twice
);

-- 2. Bookings keep the child's details as sent, and point to the child.
alter table public.bookings add column if not exists about jsonb;
alter table public.bookings add column if not exists child_id uuid references public.children (id) on delete set null;
create index if not exists bookings_child_id_idx on public.bookings (child_id);

-- 3. Whenever a booking is saved with a child's name, add or update that child and link the booking.
--    A problem here never stops the booking itself being saved. Look for warnings in the Postgres logs.
create or replace function public.link_booking_child()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  about jsonb := new.about;
  child_name text;
begin
  if jsonb_typeof(about) = 'string' then
    about := (about #>> '{}')::jsonb; -- saved as JSON text
  end if;
  child_name := nullif(btrim(about ->> 'name'), '');
  if child_name is null or jsonb_typeof(about) <> 'object' then
    return new;
  end if;

  insert into public.children as c (user_id, name, age, symptoms, duration, concern_note, seen_before)
  values (
    new.user_id::text::uuid,
    child_name,
    case when about ->> 'age' ~ '^\d{1,2}$' then (about ->> 'age')::integer end,
    case when jsonb_typeof(about -> 'symptoms') = 'array' then array(select jsonb_array_elements_text(about -> 'symptoms')) end,
    nullif(btrim(about ->> 'duration'), ''),
    nullif(btrim(about ->> 'concern_note'), ''),
    case lower(about ->> 'seenBefore') when 'true' then true when 'false' then false end
  )
  on conflict (user_id, name_key) do update set -- the newest booking's details, where it has them
    age = coalesce(excluded.age, c.age),
    symptoms = coalesce(excluded.symptoms, c.symptoms),
    duration = coalesce(excluded.duration, c.duration),
    concern_note = coalesce(excluded.concern_note, c.concern_note),
    seen_before = coalesce(excluded.seen_before, c.seen_before),
    updated_at = now()
  returning c.id into new.child_id;
  return new;
exception when others then
  raise warning 'link_booking_child: booking % saved without a child: %', new.id, sqlerrm;
  return new;
end;
$$;
revoke execute on function public.link_booking_child() from public, anon, authenticated;

drop trigger if exists link_booking_child on public.bookings;
create trigger link_booking_child
  before insert or update of about on public.bookings
  for each row execute function public.link_booking_child();

-- Bookings saved before this file with a child's details
update public.bookings set about = about where about is not null and child_id is null;

-- 4. Parents read their own children. Only the database adds or changes them.
alter table public.children enable row level security;
revoke all on public.children from anon, authenticated;
grant select on public.children to authenticated;
grant all on public.children to service_role;

drop policy if exists "Parents read their own children" on public.children;
create policy "Parents read their own children" on public.children
  for select to authenticated using ((select auth.uid()) = user_id);

commit;

notify pgrst, 'reload schema';
