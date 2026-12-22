-- Adds each child's psychologist and concern to "children", from their latest booking, for the profile's
-- "About <child>" section. Replaces link_booking_child() from 20261223000000_children.sql with a version that
-- also fills these. Run after that file and 20261224000000_save_booking_child.sql. Safe to run more than once.

begin;

alter table public.children
  add column if not exists psychologist_id text,   -- counseller_profiles.user_id, as bookings.psychologist_id holds it
  add column if not exists psychologist_name text,
  add column if not exists help_with text;          -- the concern booked for, such as "ADHD & attention"

-- A json, jsonb or text column as a JSON object, also when it holds JSON text. Empty object if it isn't one.
create or replace function public.as_object(value text)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  j jsonb := value::jsonb;
begin
  if jsonb_typeof(j) = 'string' then
    j := (j #>> '{}')::jsonb;
  end if;
  return case when jsonb_typeof(j) = 'object' then j else '{}'::jsonb end;
exception when others then
  return '{}'::jsonb;
end;
$$;

create or replace function public.link_booking_child()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  about jsonb := public.as_object(new.about::text);
  child_name text := nullif(btrim(about ->> 'name'), '');
  doctor_name text;
begin
  if child_name is null then
    return new;
  end if;
  -- The name in counseller_profiles, else the one saved with the booking.
  select nullif(btrim(cp.name), '') into doctor_name from public.counseller_profiles cp where cp.user_id::text = new.psychologist_id::text;
  doctor_name := coalesce(doctor_name, nullif(btrim(public.as_object(new.psychologist::text) ->> 'name'), ''));

  insert into public.children as c (user_id, name, age, symptoms, duration, concern_note, seen_before, psychologist_id, psychologist_name, help_with)
  values (
    new.user_id::text::uuid,
    child_name,
    case when about ->> 'age' ~ '^\d{1,2}$' then (about ->> 'age')::integer end,
    case when jsonb_typeof(about -> 'symptoms') = 'array' then array(select jsonb_array_elements_text(about -> 'symptoms')) end,
    nullif(btrim(about ->> 'duration'), ''),
    nullif(btrim(about ->> 'concern_note'), ''),
    case lower(about ->> 'seenBefore') when 'true' then true when 'false' then false end,
    nullif(btrim(new.psychologist_id::text), ''),
    doctor_name,
    nullif(btrim(new.help_with::text), '')
  )
  on conflict (user_id, name_key) do update set -- the newest booking's details, where it has them
    age = coalesce(excluded.age, c.age),
    symptoms = coalesce(excluded.symptoms, c.symptoms),
    duration = coalesce(excluded.duration, c.duration),
    concern_note = coalesce(excluded.concern_note, c.concern_note),
    seen_before = coalesce(excluded.seen_before, c.seen_before),
    psychologist_id = coalesce(excluded.psychologist_id, c.psychologist_id),
    psychologist_name = coalesce(excluded.psychologist_name, c.psychologist_name),
    help_with = coalesce(excluded.help_with, c.help_with),
    updated_at = now()
  returning c.id into new.child_id;
  return new;
exception when others then
  raise warning 'link_booking_child: booking % saved without a child: %', new.id, sqlerrm;
  return new;
end;
$$;
revoke execute on function public.link_booking_child() from public, anon, authenticated;

-- Children made before this file: the psychologist and concern of their latest booking.
update public.children c
set psychologist_id = coalesce(c.psychologist_id, latest.psychologist_id),
    psychologist_name = coalesce(c.psychologist_name, latest.psychologist_name),
    help_with = coalesce(c.help_with, latest.help_with)
from (
  select distinct on (b.child_id)
    b.child_id,
    nullif(btrim(b.psychologist_id::text), '') as psychologist_id,
    coalesce(nullif(btrim(cp.name), ''), nullif(btrim(public.as_object(b.psychologist::text) ->> 'name'), '')) as psychologist_name,
    nullif(btrim(b.help_with::text), '') as help_with
  from public.bookings b
  left join public.counseller_profiles cp on cp.user_id::text = b.psychologist_id::text
  where b.child_id is not null
  order by b.child_id, b.created_at desc nulls last
) latest
where latest.child_id = c.id;

commit;

notify pgrst, 'reload schema';
