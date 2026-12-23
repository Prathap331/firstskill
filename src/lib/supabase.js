// The only Supabase client in the app. Supabase stores and refreshes the session itself.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const link = takeLinkParams(); // before createClient, which also reads the address bar

/** Null until the two settings in .env.example are filled in. Public pages still work. */
export const supabase =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
      })
    : null;

/**
 * Restores the saved session and finishes any Google or email link that opened this page. Runs once per page load.
 * Resolves to { session, error, recovery, expired, needsOtherEmail, offline }. When offline, someone is logged in but
 * there was no connection to renew it. Supabase keeps trying, and sends an event when it succeeds.
 */
export const startup = supabase ? start().catch((error) => ({ session: null, error })) : Promise.resolve({ session: null });

/** The current session, refreshed first if its access token has expired. */
export async function getSession() {
  return supabase ? (await supabase.auth.getSession()).data.session : null;
}

/** Removes one-time link details from the address bar, so they aren't reused, bookmarked or shared. */
function takeLinkParams() {
  const here = new URL(window.location.href);
  const hash = new URLSearchParams(here.hash.slice(1));
  const get = (name) => here.searchParams.get(name) ?? hash.get(name);
  const code = get('error_code') ?? get('error');
  const found = {
    tokenHash: get('token_hash'),
    type: get('type'),
    error: code && { code, message: get('error_description') ?? '' },
  };
  if (found.tokenHash || found.error) {
    for (const name of ['token_hash', 'type', 'error', 'error_code', 'error_description']) here.searchParams.delete(name);
    if (hash.has('token_hash') || hash.has('error') || hash.has('error_code')) here.hash = '';
    window.history.replaceState(window.history.state, '', here);
  }
  return found;
}

async function start() {
  let recovery = false;
  let expired = false;
  let needsOtherEmail = false;
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') recovery = true;
    if (event === 'SIGNED_OUT') expired = true; // The saved session could no longer be refreshed.
  });

  let { error } = await supabase.auth.initialize();
  if (link.error) {
    error = link.error;
  } else if (link.tokenHash) {
    const result = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type ?? 'email' });
    error = result.error;
    if (!error) {
      expired = false;
      if (link.type === 'invite') recovery = true; // Invited people have no password yet.
      needsOtherEmail = !result.data.session; // Changing email can need a link from both addresses.
    }
  }

  // Supabase removes a code it has used. One left behind belongs to another browser or has failed.
  const here = new URL(window.location.href);
  if (here.searchParams.has('code') || here.hash.includes('access_token=')) {
    error ??= { code: 'flow_state_not_found', message: '' };
    here.searchParams.delete('code');
    here.hash = '';
    window.history.replaceState(window.history.state, '', here);
  }

  const restored = await supabase.auth.getSession();
  await new Promise((resolve) => setTimeout(resolve)); // PASSWORD_RECOVERY is sent just after initialize().
  data.subscription.unsubscribe();
  const offline = !error && restored.error?.name === 'AuthRetryableFetchError';
  return { offline, session: restored.data.session, error: error ?? restored.error, recovery, expired, needsOtherEmail };
}
