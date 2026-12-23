import { site } from '../config/site.js';
import { DUMMY_PAYMENT, TEST_AVAILABILITY } from '../config/testing.js';
import { addDays, timeKey, toDateKey, toIsoIST, todayKey, weekday } from '../lib/dates.js';
import { supabase } from '../lib/supabase.js';
import { ApiError } from './client.js';
import { programIdOf } from './packages.js';

// counseller_profiles keeps its rows from visitors, so they are read through a view that leaves out private columns
// such as bookings: supabase/migrations/20261222000000_counseller_profiles.sql.
// Until that file has been run, the table itself is read, which shows visitors nothing.
const SOURCE = 'counseller_profiles';
const TABLE = 'counseller_profiles';
// The table's own column names, capitals included.
const COLUMNS = 'user_id, name, qualification, metrics, bio, languages, specialist_programs, qualifications_training, Price, Availability, image_url';
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function initials(name) {
  const words = name.replace(/^(dr|mr|mrs|ms)\.?\s+/i, '').split(/\s+/);
  return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

/** "years_of_experience" or "casesHandled" -> "Years of experience", "Cases handled". */
const labelOf = (key) => {
  const words = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** The "metrics" column as [{ label, value }]. It may be { "years_of_experience": 8 } or [{ "label": "…", "value": "…" }]. */
function metricList(metrics) {
  const pairs = Array.isArray(metrics) ? metrics.map((m) => [m?.label, m?.value]) : Object.entries(metrics ?? {}).map(([k, v]) => [labelOf(k), v]);
  return pairs.filter(([label, value]) => label && value != null && value !== '' && typeof value !== 'object').map(([label, value]) => ({ label: String(label), value: String(value) }));
}

/** Rows of counseller_profiles, oldest first. */
export async function loadCounsellors() {
  if (!supabase) throw new ApiError(0, 'PSYCHOLOGISTS', 'We couldn’t load our psychologists. Please try again in a moment.');
  const read = (from) => supabase.from(from).select(COLUMNS).order('created_at');
  let { data, error } = await read(SOURCE);
  if (error?.code === 'PGRST205') {
    console.error(`${SOURCE} doesn’t exist yet, so psychologists can’t be shown to visitors. Run supabase/migrations/20261222000000_counseller_profiles.sql in the Supabase SQL Editor.`);
    ({ data, error } = await read(TABLE));
  }
  if (error) {
    console.error(`Could not read ${SOURCE}:`, error);
    throw new ApiError(0, 'PSYCHOLOGISTS', 'We couldn’t load our psychologists. Please try again in a moment.');
  }
  return data;
}

/**
 * Each counsellor with a name, as the pages use them. `id` is their user_id, which packages.counseller_id points to.
 * `programIds` are the programs they have packages for, plus those listed in specialist_programs.
 */
export function toPsychologists(rows, packages) {
  return rows.filter((row) => row.name?.trim()).map((row) => {
    const own = packages.filter((p) => p.counsellorId === row.user_id);
    const listed = (row.specialist_programs ?? []).map(programIdOf);
    return {
      id: row.user_id,
      name: row.name.trim(),
      initials: initials(row.name.trim()),
      qualification: row.qualification ?? '',
      training: row.qualifications_training ?? [],
      metrics: metricList(row.metrics),
      languages: row.languages ?? [],
      bio: row.bio ?? '',
      photo: row.image_url || null,
      fee: row.Price ?? own[0]?.fee ?? null,
      // Real slots are used even while testing payments.
      availability: isSlotList(row.Availability) ? row.Availability : DUMMY_PAYMENT ? TEST_AVAILABILITY : row.Availability ?? TEST_AVAILABILITY,
      programIds: [...new Set([...own.map((p) => p.programId), ...listed].filter(Boolean))],
    };
  });
}

/**
 * The counsellor website saves "Availability" as one-hour slots on the next date each comes round:
 * [{ id: 'slot_mon_1000', day: 'Monday', from_time: '2026-12-28T10:00:00+05:30', to_time: '…' }]
 */
export const isSlotList = (availability) => Array.isArray(availability) && availability.length > 0;
const startOf = (slot) => (Number.isNaN(Date.parse(slot?.from_time)) ? null : toIsoIST(toDateKey(slot.from_time), timeKey(slot.from_time)));

/** The slot that starts at this time, or undefined. */
export const slotAt = (availability, startsAt) => (isSlotList(availability) ? availability.find((slot) => startOf(slot) === startsAt) : undefined);

/** Slots as start times by weekday, the older format: { monday: ['10:00', '11:00'] }. */
export function timesByDay(availability) {
  if (!Array.isArray(availability)) return availability ?? {};
  const days = {};
  for (const startsAt of availability.map(startOf).filter(Boolean)) (days[DAYS[weekday(startsAt)]] ??= []).push(timeKey(startsAt));
  return days;
}

/** '16:00', '4:00 pm' or '4 PM' -> '16:00'. Null if it isn't a time. */
function to24Hour(text) {
  const [, h, m = '00', half] = String(text).trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap]m)?$/i) ?? [];
  if (!h) return null;
  const hour = half ? (Number(h) % 12) + (half.toLowerCase() === 'pm' ? 12 : 0) : Number(h);
  return hour < 24 && Number(m) < 60 ? `${String(hour).padStart(2, '0')}:${m}` : null;
}

/**
 * Start times from tomorrow to `to`. A list of slots gives exactly its own dates. The older format holds times by
 * weekday, by date, or both:
 * { "monday": ["16:00", "17:00"], "2026-12-25": [] }. A date replaces that weekday's times.
 * Booked times aren't removed here: see `availability` in index.js.
 */
export function openSlots(availability, from, to) {
  const start = from > todayKey() ? from : addDays(todayKey(), 1);
  if (Array.isArray(availability)) {
    const open = availability.map(startOf).filter((s) => s && toDateKey(s) >= start && toDateKey(s) <= to);
    return [...new Set(open)].sort();
  }
  const byDay = new Map(Object.entries(availability ?? {}).map(([key, times]) => [key.trim().toLowerCase(), times]));
  const slots = [];
  for (let date = start; date <= to; date = addDays(date, 1)) {
    const day = DAYS[weekday(date)];
    const times = byDay.get(date) ?? byDay.get(day) ?? byDay.get(day.slice(0, 3)) ?? [];
    if (Array.isArray(times)) slots.push(...times.map(to24Hour).filter(Boolean).map((time) => toIsoIST(date, time)));
  }
  if (byDay.size && !slots.length) console.warn('No times could be read from this Availability value:', availability);
  return [...new Set(slots)].sort();
}

/** What a single session costs. The backend must work this out again when the order is made. */
export function sessionQuote({ name, fee }, childId) {
  const isNewFamily = !childId; // Children are added to an account by their first paid session.
  if (!isNewFamily) return { lines: [{ label: `Session · ${name}`, amount: fee }], total: fee, newFamilyOffer: false };
  const offer = site.firstSessionPrice;
  const lines = [{ label: `First session · ${name}`, amount: fee ?? offer }];
  if (fee > offer) lines.push({ label: 'New family offer', amount: offer - fee });
  return { lines, total: offer, newFamilyOffer: true };
}
