import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { Loading } from '../components/Async.jsx';
import { safeNext } from '../lib/validation.js';

/** Google and email links return here. lib/supabase.js finishes the login; the login page shows any problem. */
export default function AuthCallback() {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'), '/account');
  if (loading) return <Loading />;
  return <Navigate to={user ? next : `/login?mode=login&next=${encodeURIComponent(next)}`} replace />;
}
