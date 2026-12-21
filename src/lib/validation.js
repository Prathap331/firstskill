export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Indian mobile number, with or without +91 / 0 and spaces. */
export const isMobile = (v) => /^(\+?91|0)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, ''));

export const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72; // Supabase's limit

/** What is wrong with a new password, or undefined. */
export function passwordError(v) {
  if (v.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (new TextEncoder().encode(v).length > MAX_PASSWORD) return `Use at most ${MAX_PASSWORD} characters.`;
  return undefined;
}

/** Only allow redirects to paths on this site. */
export const safeNext = (next, fallback) => (next && /^\/(?![/\\])/.test(next) ? next : fallback);
