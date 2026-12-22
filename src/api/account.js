// The account pages, read from the Supabase "bookings" table. Row-level security limits it to the parent's own rows.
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
const childId = (about) => encodeURIComponent(childName(about).toLowerCase());

/** `psychologists` loads the site's list, which a booking is matched to by id, or by name for older rows. */
export function accountApi(psychologists) {
  /** Soonest first. */
  async function bookings() {
    const session = await getSession();
    if (!session) throw new ApiError(401, 'LOGGED_OUT', 'Please log in to see your bookings.');
    const { data, error } = await supabase.from('bookings').select('*').eq('user_id', session.user.id);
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
        return { id: String(row.id), startsAt: json(row.time).from_time, helpWith: row.help_with ?? '', about, psychologist, mode: row.mode };
      })
      .filter((b) => {
        const valid = !Number.isNaN(Date.parse(b.startsAt));
        if (!valid) console.warn(`Booking ${b.id} is hidden because its time can't be read:`, b.startsAt);
        return valid;
      })
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  }
  async function ofChild(id) {
    const found = (await bookings()).filter((b) => childId(b.about) === id);
    if (!found.length) throw new ApiError(404, 'NOT_FOUND', 'We couldn’t find that child.');
    return found;
  }
  // There is no table of children, so bookings with the same name are taken to be the same child.
  function toChild({ about, helpWith, psychologist }) {
    return {
      id: childId(about), firstName: childName(about), age: about.age ?? null, school: '',
      program: programs.find((p) => p.name === helpWith) ?? { id: null, name: helpWith }, psychologist,
      signs: about.symptoms ?? [], duration: about.duration ?? '', description: about.concern_note ?? '',
    };
  }
  async function childSessions(id) {
    const now = Date.now();
    const all = (await ofChild(id)).map((b, i) => {
      const startsIn = Date.parse(b.startsAt) - now;
      return {
        id: b.id, kind: i ? 'child' : 'first', label: i ? 'Session' : 'First session', startsAt: b.startsAt, mode: b.mode,
        status: startsIn > 0 ? 'upcoming' : 'completed', psychologist: b.psychologist, canReschedule: startsIn > RESCHEDULE_NOTICE_MS,
      };
    });
    return { upcoming: all.filter((s) => s.status === 'upcoming'), completed: all.filter((s) => s.status === 'completed').reverse(), package: null };
  }

  return {
    children: async () => [...new Map((await bookings()).map((b) => [childId(b.about), toChild(b)])).values()],
    child: async (id) => toChild((await ofChild(id)).at(-1)),
    childSessions,
    // Recommendations, packages and to-dos aren't stored anywhere yet.
    childOverview: async (id) => ({ recommendation: null, nextSession: (await childSessions(id)).upcoming[0] ?? null, package: null, todos: [] }),
  };
}
