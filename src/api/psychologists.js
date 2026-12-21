import { site } from '../config/site.js';
import { DUMMY_PAYMENT, TEST_AVAILABILITY } from '../config/testing.js';
import { addDays, toIsoIST, todayKey, weekday } from '../lib/dates.js';
import { supabase } from '../lib/supabase.js';
import { ApiError } from './client.js';

// The table's own column names, capitals included.
const COLUMNS = 'id, name, qualification, languages, bio, Availability, Price';
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

function initials(name) {
  const words = name.replace(/^(dr|mr|mrs|ms)\.?\s+/i, '').split(/\s+/);
  return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

/**
 * Everyone in the Supabase "psychologists" table, plus any doctor who so far only appears in "packages".
 * `programIds` are the programs they have packages for.
 */
export async function loadPsychologists(packages) {
  const { data, error } = await supabase.from('psychologists').select(COLUMNS).order('id');
  if (error) {
    console.error('Could not read psychologists:', error);
    throw new ApiError(0, 'PSYCHOLOGISTS', 'We couldn’t load our psychologists. Please try again in a moment.');
  }
  const doctors = [...new Set(packages.map((p) => p.doctorName))];
  const unlisted = doctors.filter((name) => !data.some((row) => sameName(row.name, name)));
  return [...data, ...unlisted.map((name) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name }))].map((row) => {
    const own = packages.filter((p) => sameName(p.doctorName, row.name));
    return {
      id: String(row.id),
      name: row.name,
      initials: initials(row.name),
      qualification: row.qualification ?? '',
      languages: row.languages ?? [],
      bio: row.bio ?? '',
      fee: row.Price ?? own[0]?.fee ?? null,
      availability: DUMMY_PAYMENT ? TEST_AVAILABILITY : row.Availability ?? TEST_AVAILABILITY,
      programIds: [...new Set(own.map((p) => p.programId).filter(Boolean))],
    };
  });
}

/** '16:00', '4:00 pm' or '4 PM' -> '16:00'. Null if it isn't a time. */
function to24Hour(text) {
  const [, h, m = '00', half] = String(text).trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap]m)?$/i) ?? [];
  if (!h) return null;
  const hour = half ? (Number(h) % 12) + (half.toLowerCase() === 'pm' ? 12 : 0) : Number(h);
  return hour < 24 && Number(m) < 60 ? `${String(hour).padStart(2, '0')}:${m}` : null;
}

/**
 * Start times from tomorrow to `to`. The "Availability" column holds times by weekday, by date, or both:
 * { "monday": ["16:00", "17:00"], "2026-12-25": [] }. A date replaces that weekday's times.
 * Booked times aren't removed here, because visitors can't read other families' bookings.
 */
export function openSlots(availability, from, to) {
  const byDay = new Map(Object.entries(availability ?? {}).map(([key, times]) => [key.trim().toLowerCase(), times]));
  const slots = [];
  const start = from > todayKey() ? from : addDays(todayKey(), 1);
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
