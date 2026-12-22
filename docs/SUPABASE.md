# Supabase login: setup

Everything here is done once per Supabase project. `https://firstskill.in` stands for your live address.

## 1. Check the database

If the project already has a `user_profiles` table, run this in **SQL Editor** first:

```sql
select column_name, data_type, is_nullable, column_default
from information_schema.columns where table_schema = 'public' and table_name = 'user_profiles' order by ordinal_position;
select policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'public' and tablename = 'user_profiles';
select tgname, pg_get_triggerdef(oid) from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal;
```

Stop and adapt the migration if any of these is true:

- The user id column is `user_id`, not `id`.
- Another app writes to other columns from the browser. The migration takes that access away, so credits and subscriptions can't be edited by users.
- A policy lets everyone read or change the table. The migration keeps existing policies, so delete that one.

## 2. Create or update `user_profiles`

Run `supabase/migrations/20261221000000_user_profiles.sql` in **SQL Editor**, or `supabase db push` if the project is linked. It can be run more than once.

Then run `supabase/migrations/20261222000001_firstskill_signup_source.sql`. Your `handle_new_user()` trigger makes each account's profile from `signup_source`: `firstskill` makes a `user_profiles` row, `counsellor` a `counseller_profiles` row. This file:

- removes `sync_user_profile`, an older trigger from this project that made a `user_profiles` row for every account, counsellors included;
- keeps the email in `user_profiles` up to date when a parent changes their login email;
- adds `ensure_firstskill_profile()`. Google can't send `signup_source`, so the website calls it after a login that has no `user_profiles` row. It makes the row and marks the account `firstskill`, but never for a counsellor (`signup_source` `counsellor`, or a `counseller_profiles` row).

It changes nothing in `handle_new_user()` and deletes no rows. To find accounts that already have a profile in the wrong table, run these. They only read:

```sql
-- Triggers on auth.users. After the file above, sync_user_profile should be gone.
select tgname, pg_get_triggerdef(oid) from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal;

-- Accounts with a row in both tables. Most likely counsellors given a parent profile by sync_user_profile.
select u.id, u.email, u.created_at, u.raw_user_meta_data ->> 'signup_source' as signup_source, c.name as counsellor_name, p.full_name as parent_name
from auth.users u join public.user_profiles p on p.id = u.id join public.counseller_profiles c on c.user_id = u.id
order by u.created_at;

-- FirstSkill signups that have a counsellor row.
select u.id, u.email, u.created_at, c.name
from auth.users u join public.counseller_profiles c on c.user_id = u.id
where u.raw_user_meta_data ->> 'signup_source' = 'firstskill';
```

Check each account before deleting anything. Deleting a `user_profiles` row also loses that account's parent details.

## 3. Keys

Copy `.env.example` to `.env.local`, fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from **Project Settings > API Keys**, and restart the dev server. Set the same two on your hosting before building. The build stops if a secret or service_role key is used.

## 4. Authentication settings

**URL Configuration**

- Site URL: `https://firstskill.in`
- Redirect URLs:
  - `http://localhost:5173/**`
  - `https://firstskill.in/auth/callback**`
  - `https://firstskill.in/reset-password**`

**Sign In / Providers > Email:** enabled, Confirm email on, minimum password length 8.

**Email Templates:** paste each file from `supabase/templates/`.

| Template | File | Suggested subject |
|---|---|---|
| Confirm signup | `confirm-signup.html` | Confirm your email |
| Reset password | `reset-password.html` | Choose a new password |
| Change email address | `change-email.html` | Confirm your email change |

With Supabase's default templates, a link only works in the browser it was requested from. These work on any device. They need emails to be started from the website: a reset sent from the Supabase Dashboard gives a broken link.

**SMTP:** set up your own email sender before launch. Supabase's built-in one is for testing and sends only a few emails an hour.

## 5. Google

1. In [Google Cloud Console](https://console.cloud.google.com/), set up the OAuth consent screen (Google Auth Platform) as External, with the scopes `openid`, `email` and `profile`. Publish it, or only test users can log in.
2. Create an OAuth client of type **Web application**.
   - Authorised JavaScript origins: `http://localhost:5173` and `https://firstskill.in`
   - Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
3. In Supabase, open **Authentication > Sign In / Providers > Google**, enable it and paste the client ID and secret. The secret goes only there.

## 6. Try it

Sign up and open the email, log in, refresh, reopen the browser, reset a password from your phone, log in with Google, log out. Then check that each new account has one `user_profiles` row, no `counseller_profiles` row, and `"signup_source": "firstskill"` under **Authentication > Users > the user > Raw user metadata**.

## How it works in the code

| File | Does |
|---|---|
| `src/lib/supabase.js` | The only client. Restores the session and finishes login links |
| `src/auth/AuthContext.jsx` | Session, profile, loading state, logout and `RequireAuth` |
| `src/auth/authService.js` | Signup, login, Google, passwords, profile |
| `src/auth/messages.js` | Error wording |
