import { MIN_PASSWORD } from '../lib/validation.js';

export const EXPIRED = 'You’ve been logged out. Please log in again to continue.';
export const LINK_EXPIRED = 'This link has expired or has already been used. Please request a new one.';
const OTHER_BROWSER = 'We couldn’t finish logging you in from that link. Please log in below, or open the link in the browser you started in.';
const TOO_MANY = 'Too many attempts. Please wait a few minutes and try again.';
const EXISTS = 'You already have an account with this email. Please log in instead.';

// Supabase error codes: https://supabase.com/docs/guides/auth/debugging/error-codes
const BY_CODE = {
  invalid_credentials: 'Those details don’t match an account. Check them and try again.',
  email_not_confirmed: 'Please confirm your email first, using the link we sent you.',
  user_already_exists: EXISTS,
  email_exists: EXISTS,
  email_address_invalid: 'Enter a valid email address.',
  weak_password: `Please choose a stronger password: at least ${MIN_PASSWORD} characters and not a common one.`,
  same_password: 'Choose a password that’s different from your current one.',
  over_email_send_rate_limit: 'We’ve sent several emails already. Please wait a few minutes and try again.',
  over_request_rate_limit: TOO_MANY,
  otp_expired: LINK_EXPIRED,
  access_denied: 'Google sign-in was cancelled. Please try again.',
  flow_state_not_found: OTHER_BROWSER,
  flow_state_expired: OTHER_BROWSER,
  bad_code_verifier: OTHER_BROWSER,
  pkce_code_verifier_not_found: OTHER_BROWSER,
  signup_disabled: 'New accounts can’t be created right now. Please try again later.',
  user_banned: 'This account can’t be used. Please contact us.',
  reauthentication_needed: 'To keep your account safe, please log out, log in again and then change your password.',
  session_not_found: EXPIRED,
};

/** Words for a parent, from any Supabase error. */
export function authMessage(error) {
  if (error.name === 'AuthRetryableFetchError') return 'We couldn’t reach the login service. Check your connection and try again.';
  if (error.name === 'AuthSessionMissingError') return EXPIRED;
  if (BY_CODE[error.code]) return BY_CODE[error.code];
  if (error.status === 429) return TOO_MANY;
  console.error('Supabase:', error);
  return 'Something went wrong on our side. Please try again in a moment.';
}
