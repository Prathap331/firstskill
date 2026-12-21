-- Lets everyone, logged in or not, read psychologists on the website. Nobody can change them from the browser
-- unless another policy allows it. Expects the psychologists table to exist. Safe to run more than once.
alter table public.psychologists enable row level security;
grant select on public.psychologists to anon, authenticated;

drop policy if exists "Anyone can read psychologists" on public.psychologists;
create policy "Anyone can read psychologists" on public.psychologists
  for select to anon, authenticated using (true);
