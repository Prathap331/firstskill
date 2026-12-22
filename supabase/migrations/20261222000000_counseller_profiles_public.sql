-- Lets the website show psychologists from counseller_profiles, logged in or not.
-- The view shows only the public profile columns: never "bookings". It doesn't change the table or its policies,
-- so whatever already reads or edits counseller_profiles keeps working. Safe to run more than once.
-- It runs with its owner's rights (security_invoker = false), which is what lets visitors through; the Supabase
-- linter flags that as "Security Definer View". It is intended here: add a column only if anyone may see it.
create or replace view public.counseller_profiles_public
with (security_invoker = false) as
select
  user_id,
  name,
  qualification,
  metrics,
  bio,
  languages,
  specialist_programs,
  qualifications_training,
  "Price",
  "Availability",
  image_url,
  created_at
from public.counseller_profiles
where user_id is not null;

revoke all on public.counseller_profiles_public from anon, authenticated;
grant select on public.counseller_profiles_public to anon, authenticated;
