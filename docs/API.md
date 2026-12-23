# first skill: backend API contract

The website already calls every endpoint in sections 1–6. Build them to these shapes and the site works without frontend changes. `src/api/index.js` lists the calls.

## Conventions

- Base path: `/api/v1`. JSON in and out, camelCase keys.
- **Auth:** when someone is logged in, every request carries `Authorization: Bearer <Supabase access token>`. Verify its signature with the project's JWKS (`https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json`), its expiry, and that `aud` is `authenticated`. Return `401` for a bad token. If the API is on another domain, allow the site's origin and the `Authorization` header in CORS.
- **Money:** whole rupees as integers (`1500`). Razorpay wants paise, so convert on the server.
- **Times:** ISO 8601 with offset (`2026-12-23T16:00:00+05:30`). Dates: `YYYY-MM-DD`, in IST. The site matches slots by exact string, so always send this format.
- **Online only:** every session is a video call at `/meeting/<bookings.session_ref>` on this site, so nothing has a `mode`. The counsellor lets the parent in from their own website. Both talk through the Supabase Realtime channel `session:<session_ref>`, so both sites need the same Supabase project.
- **Enums:** `paymentMethod`: `upi`, `card`, `netbanking`.
- **Errors:** any 4xx/5xx returns `{ "error": { "code": "SLOT_TAKEN", "message": "Shown to the parent as written" } }`.
- Endpoints that return nothing use `204`.
- "Parent" below means logged in. A parent may only reach their own children, sessions, packages and orders; return `404` for anyone else's.

## 1. Catalogue (Supabase tables, no endpoints)

The website reads these straight from Supabase, and the backend must price and check bookings from the same rows.

- **Programs:** text only, in `src/content/programs.js`.
- **`packages`:** one row per counsellor's package for one program. `program` holds the program's name or id from that file, and `counseller_id` the counsellor's `counseller_profiles.user_id`. A package without a readable counsellor is hidden. Price = `session_amount` × (`child_sessions` + `parent_sessions`), less `discount_percentage`. Rows with `is_active` false are hidden.
- **`counseller_profiles`:** read through the view `counseller_profiles_public`, which leaves out `bookings`. Shown: `name`, `qualification`, `metrics`, `bio`, `languages`, `specialist_programs`, `qualifications_training`, `Price` (per session, else the package's `session_amount`), `Availability` and `image_url`. Rows without a name are hidden. `metrics` is shown as label and value, from `{ "years_of_experience": 8 }` or `[{ "label": "…", "value": "…" }]`.

`Availability` is a list of one-hour slots, saved by the counsellor website. Each has the next date it comes round:

```json
[{ "id": "slot_mon_1000", "day": "Monday", "from_time": "2026-12-28T10:00:00+05:30", "to_time": "2026-12-28T11:00:00+05:30" }]
```

The website shows exactly these dates, less the booked ones, which it gets from `GET /conselor/get-conselor?conselor_id=<user_id>`. That call answers the free slots in the same format.

The older format still works: start times by weekday, by date, or both, in IST. A date replaces that weekday's times:

```json
{ "monday": ["16:00", "17:00"], "wednesday": ["16:00"], "2026-12-25": [] }
```

Booked times can't be hidden in the older format. In both, a slot can be taken while a parent is paying, so `POST /bookings/create_booking` must check, and answer `409`.

Where a response below includes `program.tiers`, each tier is:

```jsonc
{ "id": "…", "name": "Child + parent", "childSessions": 8, "parentSessions": 4, "discountPct": 10 }
```

## 2. Accounts

Signup, login, Google, passwords and sessions are handled by Supabase Auth, straight from the browser. The backend has no login endpoints. Setup is in `docs/SUPABASE.md`.

Parent details are in the Supabase table `public.user_profiles`, whose `id` is the Supabase user id (the token's `sub`). The website reads and edits it directly under row-level security. The backend reads it with its own server-side credentials:

| Column | |
|---|---|
| `id`, `email`, `avatar_url` | Kept in step with the login |
| `full_name`, `relationship`, `mobile` | Edited by the parent. The mobile number isn't verified |
| `second_parent` | `{ "fullName": "…", "relationship": "Father" }` or null |

## 3. Referral (parent)

| Method | Path | Returns |
|---|---|---|
| GET | `/me/referral` | `{ code, url }`. The url is `https://<site>/r/<code>` |

## 4. Children (parent)

| Method | Path | Returns |
|---|---|---|
| PATCH | `/children/:id` | Nothing. Body: `{ firstName, age, school, description }` |
| GET | `/children/:id/payments` | `{ package, payments: [{ orderId, item, date, method, amount }] }` |

The website reads children and sessions from the Supabase table `bookings` (`id`, `user_id`, `psychologist_id`, `psychologist`, `time`, `help_with`, `about`), under row-level security. `about` holds the same object as in the booking body. With no table of children, bookings with the same child's name count as one child. Recommendations, packages and notes for parents aren't read yet, so they stay empty.

Goals and to-dos come from the counsellor website's `client_records` table. Parents can't read that table, as it also holds clinical notes. The database function `family_plans()` (in the counsellor project's `supabase/setup.sql`) answers `{ client_id, goals, activities }` for the parent's own children, with only the fields a parent may see, and only while the counsellor has "Goals, homework & shared summaries" switched on for them.

Messages with psychologists go straight to the Supabase table `chat_messages`, with its access rules and the functions `my_chats()` and `read_chat()` in the counsellor project's `supabase/chat.sql`. `src/lib/chat.js` is the same file in both projects.

```jsonc
// PsychologistRef
{ "id": "…", "name": "…", "initials": "AB", "fee": 1500, "availabilityText": "…" }
// Session. canReschedule is false within 24 hours of the start.
{ "id": "…", "kind": "first | child | parent", "label": "Child session 5", "startsAt": "…", "status": "upcoming | completed", "psychologist": PsychologistRef, "canReschedule": true }
// Package
{
  "id": "…", "name": "Child + parent package", "programName": "ADHD & attention", "psychologist": PsychologistRef,
  "childSessions": 8, "parentSessions": 4, "sessionsDone": 5, "childSessionsUnscheduled": 3,
  "price": 18000, "discount": 1800, "paid": 16200, "validUntil": "2027-03-31"
}
// Note: only what the psychologist chose to share with the parent, never private clinical notes
{ "id": "…", "title": "Child session 5", "date": "2026-12-18", "psychologistName": "…", "summary": "…", "tryAtHome": ["…"] }
// Todo
{ "id": "…", "type": "plan | session | note | home_practice", "title": "…", "text": "…" }
// Recommendation
{
  "id": "…", "tierId": "child-parent", "note": "…", "firstSessionDate": "2026-12-19",
  "child": { "id": "…", "firstName": "Meera", "age": 11 },
  "program": { "id": "…", "name": "…", "tiers": [] }, "psychologist": PsychologistRef
}
```

## 5. Sessions and packages (parent)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/sessions/:id/reschedule` | `{ startsAt }` | `Session`. `409 SLOT_TAKEN`, `409 TOO_LATE` |
| POST | `/packages/:id/weekly-slot` | `{ firstSessionAt }` | `{ upcoming: Session[] }`. Books the unscheduled child sessions weekly from that time, skipping holidays and taken weeks |
| GET | `/recommendations/:id` | – | `Recommendation`. `409 ALREADY_PURCHASED` |

## 6. Checkout

### Sessions (parent)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/payments/create-order` | `{ amount, userId }` | The Razorpay order, or any object with its id in `order_id` |
| POST | `/bookings/create_booking` | Below | Any JSON |

1. The site calls `/payments/create-order`. `amount` is in **whole rupees** (`99`). Razorpay counts in paise, so the backend multiplies by 100. The site refuses a Razorpay order for any other amount.
2. Razorpay's payment window opens on the site.
3. Once paid, the site calls `/bookings/create_booking`. If that fails, the parent can try again without paying twice, so the same booking may arrive more than once. Answer `409` when the time is taken.

```jsonc
// POST /bookings/create_booking
{
  "HelpWith": "ADHD & attention",
  "about": { "name": "Aarav", "age": 13, "symptoms": ["Trouble focusing"], "duration": "1–6 months", "concern_note": "…", "seenBefore": false }, // name and concern_note can be ""
  "psychologist": { "name": "…", "psychologistId": "<counseller_profiles.user_id>" },
  "time": { "id": "slot_wed_1600", "day": "Wednesday", "from_time": "2026-12-23T16:00:00+05:30", "to_time": "2026-12-23T16:50:00+05:30" },
  "psychologist_id": "<counseller_profiles.user_id>",
  "user_id": "<Supabase user id>",
  "userId": "<the same>" // the older name, sent too
}
```

**Save `about` in `bookings.about`** (a `jsonb` column), as it arrives. The database then adds the child to the `children` table, or updates them if that parent already has a child of the same name (capitals and spaces ignored), and sets `bookings.child_id`. See `supabase/migrations/20261223000000_children.sql`. Add `age: Optional[int]` to the `About` model, or the age is dropped.

Until the backend saves `about`, the website does it: after `/bookings/create_booking` succeeds it calls the database function `save_booking_child(starts_at, counsellor_id, child)`, which finds that parent's booking by psychologist and start time, fills in `about` and so adds the child. See `supabase/migrations/20261224000000_save_booking_child.sql`. The account pages read children from the `children` table.

While testing, `src/config/testing.js` holds the times shown for psychologists without `Availability`.

**Still needed before taking real money:** the site only has the browser's word that a payment succeeded. The backend must check `razorpay_signature` with the key secret, or handle Razorpay's `payment.captured` webhook, before treating a booking as paid. It must also take the user id from the token, not from `userId`, and work out the price itself. The booking body has no payment id, session mode or parent's phone number.

### Packages (parent, not connected yet)

| Method | Path | Returns |
|---|---|---|
| POST | `/orders/quote` | `{ lines: [{ label, amount }], total, newFamilyOffer }` |
| POST | `/orders` | `{ id, amount, paymentUrl }` |
| GET | `/orders/:id` | `Order`, polled every 2 seconds after payment |
| GET | `/orders/:id/receipt` | PDF file |

Quote body: `{ type: "package", recommendationId, tierId }`. In `lines`, a discount is a negative `amount`, and `null` shows the label alone. The site sends the parent to `paymentUrl`, which returns them to `/checkout/confirmation?order=<id>`.

```jsonc
// POST /orders
{ "type": "package", "recommendationId": "…", "tierId": "child-parent", "paymentMethod": "upi", "consents": { "guardian": true, "policies": true } }

// Order
{
  "id": "…", "type": "package", "status": "pending | paid | failed", "amount": 16200, "childName": "Aarav", "psychologistName": "…",
  "packageName": "Child + parent package", "childSessions": 8, "parentSessions": 4
}
```

## 7. Rules the backend must enforce

- **Price:** always recalculate. Package total = sessions × fee, less `round(price × discountPct / 100)`. Never trust an amount from the browser.
- **₹99 offer:** once per child.
- **Slots:** use a database constraint so two parents can't book the same one.
- **Order ids:** make them long and random.
- **Self-harm answer:** when `signs` includes `Talks about hurting themselves`, alert a person straight away. The site tells the parent the booking will be prioritised.
- **Consent:** store who agreed, when, and to which policy version. If `relationship` is `Self`, reject ages under 18.
- **Health data about children:** encrypt it, log who reads it and limit it to the assigned psychologist. Get legal advice on the DPDP Act and POCSO reporting duties.
- **Rate limits:** quote and orders. Supabase limits login, signup and password emails.

## 8. Staff side (no screens designed yet)

Parents see nothing in their account until staff can enter it, so these are needed too. Shapes are open.

| Method | Path | Purpose |
|---|---|---|
| POST | `/staff/auth/login` | Separate staff login with roles: psychologist, admin |
| GET | `/staff/sessions?from&to` | A psychologist's calendar |
| PATCH | `/staff/sessions/:id` | Mark completed, missed or cancelled |
| POST | `/staff/sessions` | Schedule parent sessions |
| POST | `/staff/sessions/:id/notes` | Share a note and "try at home" list |
| PUT | `/staff/children/:id/goals` | Set goals |
| POST | `/staff/children/:id/recommendations` | Recommend a package |
| PUT | `/staff/psychologists/:id/schedule` | Weekly hours, holidays, time off |
| GET, POST, PATCH | `/staff/psychologists` | Manage profiles, fees and photos |
| GET | `/staff/orders` | List orders |
| POST | `/staff/orders/:id/refund` | Refund an order |

## 9. Background jobs

- Reminders a day and 2 hours before each session
- Video links 30 minutes before online sessions
- Booking confirmations and receipts
- The intake form promised on the confirmation page
- New-note alerts and monthly progress summaries
- Releasing held slots when payment isn't completed
