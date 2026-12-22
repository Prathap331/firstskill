// Everything the pages ask of Supabase. Errors are thrown with a message that can be shown as it is.
import { supabase } from '../lib/supabase.js';
import { authMessage } from './messages.js';

const COLUMNS = 'id, full_name, email, avatar_url, relationship, mobile, second_parent';

function client() {
  if (supabase) return supabase;
  throw new Error(
    import.meta.env.DEV
      ? 'Supabase isn’t connected yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local and restart.'
      : 'Logging in isn’t available right now. Please try again later.',
  );
}

function check({ data, error }) {
  if (error) throw Object.assign(new Error(authMessage(error)), { code: error.code });
  return data;
}

const callbackUrl = (next) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

// Sent with every signup from this website. The database trigger handle_new_user() reads it and makes a
// user_profiles row, never a counseller_profiles one. The website itself never inserts profiles.
const SIGNUP_SOURCE = 'firstskill';

/** Resolves to false when the email address must be confirmed before logging in. */
export async function signUp({ fullName, email, password, next }) {
  const options = { data: { full_name: fullName, signup_source: SIGNUP_SOURCE }, emailRedirectTo: callbackUrl(next) };
  return Boolean(check(await client().auth.signUp({ email, password, options })).session);
}

export async function logIn({ email, password, next }) {
  try {
    check(await client().auth.signInWithPassword({ email, password }));
  } catch (error) {
    if (error.code !== 'email_not_confirmed') throw error;
    // The password was right, so this is their account: send the link again in case the first one expired.
    check(await client().auth.resend({ type: 'signup', email, options: { emailRedirectTo: callbackUrl(next) } }));
    throw new Error('Please confirm your email first. We’ve just sent you a new link.');
  }
}

/** Leaves the site for Google, which returns to /auth/callback. */
export async function logInWithGoogle(next) {
  check(await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl(next) } }));
}

export async function sendResetLink(email, next) {
  const redirectTo = `${window.location.origin}/reset-password?next=${encodeURIComponent(next)}`;
  check(await client().auth.resetPasswordForEmail(email, { redirectTo }));
}

/** For someone who has just opened a reset link. */
export async function setNewPassword(password) {
  check(await client().auth.updateUser({ password }));
}

/** False for people who have only ever used Google. */
export const hasPassword = (session) => session.user.app_metadata.providers?.includes('email') ?? true;

export async function changePassword({ session, currentPassword, newPassword }) {
  if (!hasPassword(session)) return setNewPassword(newPassword);
  const { error } = await client().auth.signInWithPassword({ email: session.user.email, password: currentPassword });
  if (error?.code === 'invalid_credentials') throw new Error('Your current password isn’t right. Please try again.');
  check({ error });
  check(await client().auth.updateUser({ password: newPassword, current_password: currentPassword }));
}

/** Resolves to true when the change is waiting for a confirmation link to be opened. */
export async function changeEmail(email) {
  const { user } = check(await client().auth.updateUser({ email }, { emailRedirectTo: callbackUrl('/account/profile') }));
  return Boolean(user.new_email);
}

const toUser = (row, authUser) => ({
  id: authUser.id,
  fullName: row.full_name || authUser.user_metadata.full_name || authUser.user_metadata.name || '',
  avatarUrl: row.avatar_url || authUser.user_metadata.avatar_url || '',
  email: row.email || authUser.email || '',
  relationship: row.relationship ?? '',
  mobile: String(row.mobile ?? ''), // a numeric column
  secondParent: row.second_parent ?? null,
});

/** The database creates the profile. If it can't be read, the login still works with the details Supabase Auth holds. */
export async function loadProfile(authUser) {
  const read = () => client().from('user_profiles').select(COLUMNS).eq('id', authUser.id).maybeSingle();
  let { data, error } = await read();
  if (!error && !data) {
    // A Google signup can't send signup_source, so handle_new_user() made no row. The database makes it
    // now, unless this is a counsellor's account: supabase/migrations/*_firstskill_signup_source.sql.
    const made = await client().rpc('ensure_firstskill_profile');
    if (made.error) console.error('Could not create user_profiles:', made.error);
    else if (made.data) ({ data, error } = await read());
  }
  if (error || !data) console.error('Could not read user_profiles:', error ?? 'no row for this account');
  return toUser(data ?? {}, authUser);
}

/** `changes` uses the column names. Send only what changed, so nothing else can be overwritten. */
export async function saveProfile(authUser, { ...changes }) {
  // The column is numeric, so it can't take '', spaces or dashes. Saved as the 10 digits without +91.
  if ('mobile' in changes) changes.mobile = changes.mobile.replace(/\D/g, '').slice(-10) || null;
  const { data, error } = await client().from('user_profiles').update(changes).eq('id', authUser.id).select(COLUMNS).single();
  if (error) {
    console.error('Could not save user_profiles:', error);
    throw new Error('We couldn’t save your changes. Please try again in a moment.');
  }
  return toUser(data, authUser);
}
