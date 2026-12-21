-- Lets everyone, logged in or not, read package prices on the website. Nobody can change them from the browser
-- unless another policy allows it. Expects the packages table to exist. Safe to run more than once.
alter table public.packages enable row level security;
grant select on public.packages to anon, authenticated;

drop policy if exists "Anyone can read packages" on public.packages;
create policy "Anyone can read packages" on public.packages
  for select to anon, authenticated using (true);
