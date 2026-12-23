// The account pages. Children come from the Supabase "children" table, sessions from "bookings".
// Row-level security limits both to the parent's own rows.
import { site } from '../config/site.js';
import { programs } from '../content/programs.js';
import { getSession, supabase } from '../lib/supabase.js';
import { ApiError } from './client.js';

const RESCHEDULE_NOTICE_MS = 24 * 60 * 60 * 1000;
const NO_CHILD = 'Your child';
/** How a counsellor writes that homework is finished. Progress is free text there. */
const FINISHED = /^\s*(done|completed?|finished|100\s*%)\s*[.!]?\s*$/i;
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

  /**
   * Soonest first, without cancelled ones. The counsellor website sets bookings.status.
   * `room` (bookings.session_ref) is the video room, the same id the counsellor's side uses.
   */
  async function bookings(userId) {
    const { data, error } = await supabase.from('bookings').select('*').eq('user_id', userId);
    if (error) {
      console.error('Could not read bookings:', error);
      throw new ApiError(0, 'BOOKINGS', 'We couldn’t load your bookings. Please try again in a moment.');
    }
    const people = await psychologists();
    return data
      .filter((row) => row.status !== 'cancelled')
      .map((row) => {
        const about = json(row.about);
        const { name = 'Your psychologist' } = json(row.psychologist);
        const psychologist = people.find((p) => p.id === row.psychologist_id) ?? people.find((p) => p.name === name) ?? { id: row.psychologist_id, name, initials: '', fee: null };
        const { from_time: startsAt, to_time: endsAt } = json(row.time);
        return { id: String(row.id), childId: row.child_id ?? null, startsAt, endsAt: Number.isNaN(Date.parse(endsAt)) ? null : endsAt, helpWith: row.help_with ?? '', about, psychologist, room: row.session_ref ?? null, closed: row.status === 'done' || row.status === 'noshow' };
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

  /**
   * The goals and homework the child's counsellor shares, from the counsellor website's client_records.
   * Empty if they can't be read, so the sessions still show.
   */
  async function childPlan(kid) {
    const [userId, { data, error }] = await Promise.all([ownId(), supabase.rpc('family_plans')]);
    if (error) {
      console.error('Could not read goals and homework. Has the counsellor project’s latest supabase/setup.sql been run?', error);
      return { goals: [], todos: [] };
    }
    // A record belongs to the child, or to the parent's account when the booking wasn't linked to a child.
    const ids = new Set([kid.id, ...kid.bookings.map((b) => b.childId ?? userId)]);
    const plans = data.filter((p) => ids.has(p.client_id));
    return {
      goals: plans.flatMap((p) => p.goals).map((g) => ({ id: g.id, title: g.title, forParent: g.who === 'parent', by: g.by || '', percent: Math.min(100, Math.max(0, Number(g.pct) || 0)) })),
      todos: plans.flatMap((p) => p.activities)
        .filter((a) => !FINISHED.test(a.done ?? ''))
        .map((a) => ({ id: a.id, type: 'home_practice', title: a.title, text: [a.who && `For ${a.who}`, a.often, a.due && `Due ${a.due}`, a.done].filter(Boolean).join(' · ') })),
    };
  }

  async function childSessions(id) {
    const now = Date.now();
    const kid = await find(id);
    const plan = await childPlan(kid);
    const all = kid.bookings.map((b, i) => {
      const startsIn = Date.parse(b.startsAt) - now;
      // Upcoming until it ends, so a parent can still join, or rejoin, once it has started.
      const ends = b.endsAt ? Date.parse(b.endsAt) : Date.parse(b.startsAt) + site.sessionMinutes * 60000;
      return {
        id: b.id, kind: i ? 'child' : 'first', label: i ? 'Session' : 'First session', startsAt: b.startsAt, endsAt: b.endsAt, helpWith: b.helpWith, room: b.room,
        status: ends > now && !b.closed ? 'upcoming' : 'completed', psychologist: b.psychologist, canReschedule: startsIn > RESCHEDULE_NOTICE_MS,
      };
    });
    return { upcoming: all.filter((s) => s.status === 'upcoming'), completed: all.filter((s) => s.status === 'completed').reverse(), package: null, ...plan };
  }

  async function meeting(room) {
    const found = (await bookings(await ownId())).find((b) => b.room === room);
    if (!found) throw new ApiError(404, 'NOT_FOUND', 'We couldn’t find this session in your account. It may have been cancelled.');
    return found;
  }

  return {
    meeting,
    children: async () => (await family()).map(toChild),
    child: async (id) => toChild(await find(id)),
    childSessions,
    // Recommendations and packages aren't read yet.
    childOverview: async (id) => {
      const { upcoming, goals, todos } = await childSessions(id);
      return { recommendation: null, nextSession: upcoming[0] ?? null, package: null, goals, todos };
    },
    // Counsellors have no way to write a note for parents yet.
    childProgress: async (id) => ({ goals: (await childPlan(await find(id))).goals, notes: [] }),
  };
}
