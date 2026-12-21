-- Lets parents see their own bookings on the website, and nobody else's. Only the backend can add or change them,
-- so it must connect with the secret (service_role) key. Expects the bookings table to exist. Safe to run more than once.
begin;

-- The child's name, symptoms, duration and note from the booking form. The backend needs to save "about" here.
alter table public.bookings add column if not exists about jsonb;

alter table public.bookings enable row level security;
revoke all on public.bookings from anon, authenticated;
grant select on public.bookings to authenticated;
grant all on public.bookings to service_role;

drop policy if exists "Parents read their own bookings" on public.bookings;
create policy "Parents read their own bookings" on public.bookings
  for select to authenticated using ((select auth.uid())::text = user_id::text);

commit;
