// All sessions happen in India, so every date is shown in IST whatever the visitor's timezone.
const IST_OFFSET_MS = 330 * 60 * 1000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const isDateOnly = (v) => typeof v === 'string' && v.length === 10;

/** Returns a Date whose UTC fields read as IST wall-clock values. */
function ist(value) {
  if (isDateOnly(value)) return new Date(`${value}T00:00:00Z`);
  return new Date(new Date(value).getTime() + IST_OFFSET_MS);
}

export const toDateKey = (value) => ist(value).toISOString().slice(0, 10);
export const todayKey = () => toDateKey(Date.now());
export const weekday = (value) => ist(value).getUTCDay();
export const dayOfMonth = (value) => ist(value).getUTCDate();
export const monthShort = (value) => MONTHS[ist(value).getUTCMonth()];
export const timeKey = (value) => ist(value).toISOString().slice(11, 16);

export function addDays(dateKey, n) {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** ('2026-12-23', '16:00') -> '2026-12-23T16:00:00+05:30' */
export const toIsoIST = (dateKey, time) => `${dateKey}T${time}:00+05:30`;

/** Same format as above, `n` minutes later. */
export function addMinutes(value, n) {
  const end = new Date(value).getTime() + n * 60 * 1000;
  return toIsoIST(toDateKey(end), timeKey(end));
}

/** Monday of the week containing the date. */
export const startOfWeek = (dateKey) => addDays(dateKey, -((weekday(dateKey) + 6) % 7));

/** Wed 23 Dec */
export const formatDay = (value) => `${DAYS[weekday(value)]} ${dayOfMonth(value)} ${monthShort(value)}`;

/** 23 Dec 2026 */
export const formatDate = (value) => `${dayOfMonth(value)} ${monthShort(value)} ${ist(value).getUTCFullYear()}`;

/** 4:00 pm */
export function formatTime(value) {
  const d = ist(value);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`;
}
