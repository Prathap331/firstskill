-- Lets a logged-in parent read their own bookings, for "My account" (Home, Sessions).
-- It only adds a read rule. It takes no access away from anyone and doesn't change how bookings are saved,
-- so the backend keeps working whichever key it uses. Safe to run more than once.
--
-- To see the rules bookings has, before or after:
--   select policyname, cmd, roles, qual from pg_policies where schemaname = 'public' and tablename = 'bookings';
--   select relrowsecurity from pg_class where oid = 'public.bookings'::regclass;

begin;

grant select on public.bookings to authenticated;

drop policy if exists "Parents read their own bookings" on public.bookings;
create policy "Parents read their own bookings" on public.bookings
  for select to authenticated using ((select auth.uid())::text = user_id::text);

commit;

notify pgrst, 'reload schema';
