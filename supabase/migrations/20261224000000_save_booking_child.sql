-- Saves the child from a booking into "children", even though the backend doesn't save the booking's "about".
-- After the backend has saved a booking, the website calls save_booking_child() with the booking's start time,
-- the psychologist and the child's details. It finds that parent's booking, adds the details the booking lacks
-- (all of them, or the age the backend leaves out) and lets the trigger from 20261223000000_children.sql add or
-- update the child and set bookings.child_id. Safe to run more than once. Deletes nothing.

begin;

-- The start of a booking from its "time" column: { "from_time": "…" }, stored as json, jsonb, text or JSON text.
create or replace function public.booking_start(value text)
returns timestamptz
language plpgsql
stable
set search_path = ''
as $$
declare
  j jsonb := value::jsonb;
begin
  if jsonb_typeof(j) = 'string' then
    j := (j #>> '{}')::jsonb;
  end if;
  return (j ->> 'from_time')::timestamptz;
exception when others then
  return null;
end;
$$;

create or replace function public.save_booking_child(starts_at text, counsellor_id text, child jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  booking record;
  linked uuid;
begin
  if uid is null or jsonb_typeof(child) <> 'object' or nullif(btrim(child ->> 'name'), '') is null then
    return null;
  end if;

  -- Only the caller's own booking, for that psychologist and time.
  select b.id, b.about into booking
  from public.bookings b
  where b.user_id::text = uid::text
    and b.psychologist_id::text = counsellor_id
    and public.booking_start(b.time::text) = public.booking_start(jsonb_build_object('from_time', starts_at)::text)
  order by b.created_at desc nulls last
  limit 1;
  if not found then
    return null;
  end if;

  -- What the booking already holds wins. The website's copy fills in the rest.
  update public.bookings
  set about = child || case when jsonb_typeof(booking.about) = 'object' then booking.about else '{}'::jsonb end
  where id = booking.id
  returning child_id into linked;
  return linked;
end;
$$;
revoke execute on function public.save_booking_child(text, text, jsonb) from public, anon;
grant execute on function public.save_booking_child(text, text, jsonb) to authenticated;

commit;

notify pgrst, 'reload schema';
