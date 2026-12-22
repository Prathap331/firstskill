// The account pages. Children come from the Supabase "children" table, sessions from "bookings".
// Row-level security limits both to the parent's own rows.
import { programs } from '../content/programs.js';
import { getSession, supabase } from '../lib/supabase.js';
import { ApiError } from './client.js';

const RESCHEDULE_NOTICE_MS = 24 * 60 * 60 * 1000;
const NO_CHILD = 'Your child';
/** JSON columns arrive as objects, or as text if the backend stored them that way. */
function json(value) {
  try {
    return (typeof value === 'string' ? JSON.parse(value) : value) ?? {};
  } catch {
    return {};
  }
}
const childName = (about) => about.name?.trim() || NO_CHILD;
/** A name as the database matches it (children.name_key): capitals and extra spaces ignored. */
const nameKey = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/** `psychologists` loads the site's list, which a booking is matched to by id, or by name for older rows. */
export function accountApi(psychologists) {
  async function ownId() {
    const session = await getSession();
    if (!session) throw new ApiError(401, 'LOGGED_OUT', 'Please log in to see your bookings.');
    return session.user.id;
  }

  /** Soonest first. */
  async function bookings(userId) {
    const { data, error } = await supabase.from('bookings').select('*').eq('user_id', userId);
    if (error) {
      console.error('Could not read bookings:', error);
      throw new ApiError(0, 'BOOKINGS', 'We couldn’t load your bookings. Please try again in a moment.');
    }
    const people = await psychologists();
    return data
      .map((row) => {
        const about = json(row.about);
        const { name = 'Your psychologist' } = json(row.psychologist);
        const psychologist = people.find((p) => p.id === row.psychologist_id) ?? people.find((p) => p.name === name) ?? { id: row.psychologist_id, name, initials: '', fee: null };
        const { from_time: startsAt, to_time: endsAt } = json(row.time);
        return { id: String(row.id), childId: row.child_id ?? null, startsAt, endsAt: Number.isNaN(Date.parse(endsAt)) ? null : endsAt, helpWith: row.help_with ?? '', about, psychologist, mode: row.mode };
      })
      .filter((b) => {
        const valid = !Number.isNaN(Date.parse(b.startsAt));
        if (!valid) console.warn(`Booking ${b.id} is hidden because its time can't be read:`, b.startsAt);
        return valid;
      })
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  }

  /** The "children" table, oldest first. Empty if it can't be read, so the pages fall back to the bookings. */
  async function childRows(userId) {
    // Every column, so this still works before the psychologist columns have been added.
    const { data, error } = await supabase.from('children').select('*').eq('user_id', userId).order('created_at');
    if (error) console.error('Could not read children. Has supabase/migrations/20261223000000_children.sql been run?', error);
    return data ?? [];
  }

  /**
   * Each child with their bookings: those linked by bookings.child_id, or for older bookings, the same name.
   * Bookings that match no child in the table make a child of their own from their "about".
   */
  async function family() {
    const userId = await ownId();
    const [all, rows, people] = await Promise.all([bookings(userId), childRows(userId), psychologists()]);
    // Children are only made from bookings, so having children but no bookings means the bookings are hidden.
    if (rows.length && !all.length) console.warn('No bookings could be read for this parent, though they have children. Run supabase/migrations/20261226000000_bookings_parent_read.sql in the Supabase SQL Editor.');
    const kids = new Map(rows.map((row) => [row.id, { row, bookings: [] }]));
    const byName = new Map(rows.map((row) => [nameKey(row.name), row.id]));
    for (const b of all) {
      const name = nameKey(childName(b.about));
      const key = (kids.has(b.childId) && b.childId) || byName.get(name) || encodeURIComponent(name);
      if (!kids.has(key)) kids.set(key, { row: null, bookings: [] });
      kids.get(key).bookings.push(b);
    }
    return [...kids].map(([id, kid]) => ({ id, ...kid, people }));
  }

  async function find(id) {
    const kid = (await family()).find((k) => k.id === id);
    if (!kid) throw new ApiError(404, 'NOT_FOUND', 'We couldn’t find that child.');
    return kid;
  }

  /** The children table's psychologist, as the site lists them when it can. */
  function rowPsychologist(row, people) {
    if (!row?.psychologist_id && !row?.psychologist_name) return null;
    return people.find((p) => p.id === row.psychologist_id) ?? { id: row.psychologist_id, name: row.psychologist_name || 'Your psychologist', initials: '', fee: null };
  }

  // Everything from the children table where it has it; otherwise from the child's latest booking.
  function toChild({ id, row, bookings: own, people }) {
    const latest = own.at(-1);
    const about = latest?.about ?? {};
    const helpWith = row?.help_with || latest?.helpWith || '';
    return {
      id,
      firstName: row?.name ?? childName(own[0].about),
      age: row?.age ?? about.age ?? null,
      school: '',
      program: programs.find((p) => p.name === helpWith) ?? { id: null, name: helpWith },
      psychologist: rowPsychologist(row, people) ?? latest?.psychologist ?? { id: null, name: 'Not booked yet', initials: '', fee: null },
      signs: row?.symptoms ?? about.symptoms ?? [],
      duration: row?.duration ?? about.duration ?? '',
      description: row?.concern_note ?? about.concern_note ?? '',
    };
  }

  async function childSessions(id) {
    const now = Date.now();
    const all = (await find(id)).bookings.map((b, i) => {
      const startsIn = Date.parse(b.startsAt) - now;
      return {
        id: b.id, kind: i ? 'child' : 'first', label: i ? 'Session' : 'First session', startsAt: b.startsAt, endsAt: b.endsAt, helpWith: b.helpWith, mode: b.mode,
        status: startsIn > 0 ? 'upcoming' : 'completed', psychologist: b.psychologist, canReschedule: startsIn > RESCHEDULE_NOTICE_MS,
      };
    });
    return { upcoming: all.filter((s) => s.status === 'upcoming'), completed: all.filter((s) => s.status === 'completed').reverse(), package: null };
  }

  return {
    children: async () => (await family()).map(toChild),
    child: async (id) => toChild(await find(id)),
    childSessions,
    // Recommendations, packages and to-dos aren't stored anywhere yet.
    childOverview: async (id) => ({ recommendation: null, nextSession: (await childSessions(id)).upcoming[0] ?? null, package: null, todos: [] }),
  };
}
