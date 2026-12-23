import { Fragment, createContext, use, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loading } from '../components/Async.jsx';
import { bookingDraft, recovery } from '../lib/storage.js';
import { startup, supabase } from '../lib/supabase.js';
import { loadProfile } from './authService.js';
import { EXPIRED, authMessage } from './messages.js';

const AuthContext = createContext(null);
export const useAuth = () => use(AuthContext);

function startupNotice({ error, expired, needsOtherEmail }) {
  if (error) return { kind: 'error', text: authMessage(error) };
  if (expired) return { kind: 'error', text: EXPIRED };
  if (needsOtherEmail) return { kind: 'success', text: 'Thank you. Now open the link we sent to your other email address to finish the change.' };
  return null;
}

/**
 * session          Supabase's session, or null
 * user             the parent's profile, or null
 * loading          still finding out who is logged in
 * isAuthenticated  logged in, with the profile ready
 * notice           { kind, text } about something that happened outside a form, such as an expired link
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [started, setStarted] = useState(false);
  const [profile, setUser] = useState(null);
  const [notice, setNotice] = useState(null);
  const leaving = useRef(false);

  useEffect(() => {
    let active = true;
    // Only set state in this callback: waiting for another Supabase call inside it can deadlock.
    let waiting = false; // for a connection, to renew a saved login
    const listener = supabase?.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (waiting && event !== 'INITIAL_SESSION') setStarted(true);
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') setNotice((n) => (n?.kind === 'error' ? null : n)); // The problem is over.
      if (event === 'SIGNED_OUT') {
        recovery.clear();
        if (!leaving.current) setNotice({ kind: 'error', text: EXPIRED });
      }
    });
    startup.then((result) => {
      if (!active) return;
      if (result.offline) {
        waiting = true; // Keep loading rather than showing the login page.
        return;
      }
      if (result.recovery) recovery.set(result.session?.user.id);
      setSession(result.session);
      setNotice(startupNotice(result));
      setStarted(true);
    });
    return () => {
      active = false;
      listener?.data.subscription.unsubscribe();
    };
  }, []);

  // Token refreshes keep the same id and email, so they don't reload the profile.
  const authUser = session?.user;
  useEffect(() => {
    if (!authUser) return undefined;
    let active = true;
    loadProfile(authUser).then((loaded) => active && setUser(loaded));
    return () => {
      active = false;
    };
  }, [authUser?.id, authUser?.email]);

  const user = authUser && profile?.id === authUser.id ? profile : null;
  const loading = !started || Boolean(authUser && !user);

  const value = useMemo(
    () => ({
      session,
      user,
      loading,
      isAuthenticated: Boolean(user),
      notice,
      setUser,
      setNotice,
      logout: async () => {
        leaving.current = true;
        await supabase.auth.signOut({ scope: 'local' }); // This device only. Works offline too.
        bookingDraft.clear();
        // A full page load also clears family details held in memory.
        window.location.replace('/login?mode=login');
      },
    }),
    [session, user, loading, notice],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const { pathname, search } = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to={`/login?mode=login&next=${encodeURIComponent(pathname + search)}`} replace />;
  // Keyed so that one person's details never stay on screen after another logs in from a second tab.
  return <Fragment key={user.id}>{children}</Fragment>;
}
