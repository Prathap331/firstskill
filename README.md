# first skill website

React 19, Vite and React Router. Needs Node 22.12 or newer.

```
npm install
npm run dev       # http://localhost:3000
npm run build     # output in dist/
```

## Backend

Payments, booked sessions and account pages come from the backend described in `docs/API.md`. Point the site at it with `VITE_API_URL` or, in development, `API_PROXY_TARGET` in `.env.local`. Until then those sections show an error.

Packages, psychologists and their available times come from the Supabase tables `packages` and `counseller_profiles` instead.

## Testing bookings without paying

With `VITE_USE_MOCK=true` in `.env.local`, `npm run dev` treats every payment as successful and opens every slot. The booking still goes to `/bookings/create_booking` on the backend at `VITE_API_URL`, and the account pages read it back from the Supabase table `bookings`. Production builds ignore the setting.

## Payments

Razorpay's window opens at checkout. Put the key id (`rzp_test_…`) in `.env.local` as `VITE_RAZORPAY_KEY_ID`; the key secret belongs on the backend only. While testing, `src/config/testing.js` supplies times and a psychologist id. Delete it before launch.

## Video sessions

"Join online" opens `/meeting/…`, which asks the counsellor to let the parent in. `src/lib/call.js` must match the file of the same name in the counsellor project. If you set `VITE_TURN_URL`, `VITE_TURN_USERNAME` and `VITE_TURN_CREDENTIAL` there (for networks that block direct calls), set them here too.

## Login

Supabase Auth handles signup, login, Google and passwords. Setup steps are in `docs/SUPABASE.md`. Until its two keys are in `.env.local`, the public pages work but nobody can log in.

## Where things are

| Path | What |
|---|---|
| `docs/API.md` | Every backend endpoint the site needs |
| `docs/SUPABASE.md` | Login setup: database, keys, emails, Google |
| `supabase/` | Database migration and email templates |
| `src/auth/` | Login state and everything sent to Supabase |
| `src/config/site.js` | Address, phone, email and policy links |
| `src/content/` | Home page text, programs, form options |
| `src/api/` | Backend calls |
| `src/pages/` | One file per page; `account/` has the parent account tabs |
| `src/styles/` | `base.css` shared, `site.css` public pages, `flows.css` booking, login and account |

`vercel.json` sends every page address to `index.html`, so `/book` opens directly and survives a refresh. Another host needs the same rule.
# firstskill
