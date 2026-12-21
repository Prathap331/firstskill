import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { setNewPassword } from '../auth/authService.js';
import { LINK_EXPIRED } from '../auth/messages.js';
import { Loading } from '../components/Async.jsx';
import Field from '../components/Field.jsx';
import { recovery } from '../lib/storage.js';
import { passwordError, safeNext } from '../lib/validation.js';
import { AuthHeader } from './Login.jsx';

/** Opened from a reset link, or the "set your password" link sent after a guest booking. */
export default function ResetPassword() {
  const { user, loading, notice } = useAuth();
  const [params] = useSearchParams();
  const [password, setPassword] = useState('');
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  // Being logged in isn't enough: only someone who opened the emailed link can skip the current password.
  const allowed = user && recovery.get() === user.id;
  const submit = async (e) => {
    e.preventDefault();
    const invalid = passwordError(password);
    setError(invalid);
    if (invalid) return;
    setBusy(true);
    try {
      await setNewPassword(password);
      setDone(true);
      recovery.clear();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  if (loading) return <Loading />;
  return (
    <div className="app">
      <title>Choose a password — first skill</title>
      <AuthHeader />
      <main className="container auth auth--single">
        <div className="card auth__card">
          <h1 className="card-title">Choose a new password</h1>
          {!done && !allowed && <p className="notice notice--error" role="alert">{notice?.text ?? LINK_EXPIRED}</p>}
          {!done && allowed && (
            <form onSubmit={submit} noValidate>
              <Field label="New password" type="password" autoComplete="new-password" value={password} error={error} onChange={(e) => setPassword(e.target.value)} />
              <button className="btn btn--navy btn--lg" disabled={busy}>{busy ? 'Please wait…' : 'Save password'}</button>
            </form>
          )}
          {done && <p className="notice notice--success" role="status">Your password is saved and you’re logged in.</p>}
          {user ? <Link to={safeNext(params.get('next'), '/account')} className="accent-link">Go to my account →</Link> : <Link to="/login?mode=login" className="accent-link">Go to log in →</Link>}
        </div>
      </main>
    </div>
  );
}
