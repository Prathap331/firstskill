import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { logIn, logInWithGoogle, sendResetLink, signUp } from '../auth/authService.js';
import { Loading } from '../components/Async.jsx';
import Field from '../components/Field.jsx';
import { PolicyLink } from '../components/Footer.jsx';
import { Logo } from '../components/Header.jsx';
import { IconTile } from '../components/Icon.jsx';
import PhotoSlot from '../components/PhotoSlot.jsx';
import { site } from '../config/site.js';
import { isEmail, passwordError, safeNext } from '../lib/validation.js';

const BENEFITS = [
  ['calendar', 'Add each child and see all their upcoming sessions'],
  ['note', 'Progress updates and parent-counselling notes'],
  ['card', 'Receipts, package balance and easy rescheduling'],
];
const emailError = (v) => (isEmail(v) ? undefined : 'Enter a valid email address.');

export function AuthHeader() {
  return (
    <header className="container header"><Logo /><Link to="/" style={{ fontSize: 15 }}>← Back to site</Link></header>
  );
}

function ForgotPassword({ onBack, next }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const invalid = emailError(email);
    setError(invalid);
    if (invalid) return;
    setBusy(true);
    try {
      await sendResetLink(email.trim(), next);
      setSent(true);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <>
      <div className="stack stack--sm">
        <h2 className="card-title">Reset your password</h2>
        <p className="text muted">We’ll send you a link to choose a new one.</p>
      </div>
      {sent ? (
        <p className="notice notice--success" role="status">If an account matches that email, a reset link is on its way. Please check your inbox and spam folder.</p>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field label="Email" type="email" autoComplete="username" placeholder="you@example.com" value={email} error={error} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn btn--navy btn--lg" disabled={busy}>{busy ? 'Please wait…' : 'Send reset link'}</button>
        </form>
      )}
      <button className="link-button accent-link" onClick={onBack}>← Back to log in</button>
    </>
  );
}

function AccountForm({ mode, onForgot, next }) {
  const { setNotice } = useAuth();
  const isSignup = mode === 'signup';
  const [values, setValues] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);
  const field = (name) => ({ value: values[name], error: errors[name], onChange: (e) => setValues({ ...values, [name]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    const found = {
      fullName: isSignup && !values.fullName.trim() ? 'Enter your name.' : undefined,
      email: emailError(values.email),
      password: !values.password ? 'Enter your password.' : isSignup ? passwordError(values.password) : undefined,
      confirm: isSignup && values.confirm !== values.password ? 'The two passwords don’t match.' : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    const { fullName, password } = values;
    const email = values.email.trim();
    run(async () => {
      if (isSignup) setConfirmSent(!(await signUp({ fullName: fullName.trim(), email, password, next })));
      else await logIn({ email, password, next });
    });
  };
  // Pressing Back on Google's page can bring this one back exactly as it was left.
  useEffect(() => {
    const restore = (e) => e.persisted && setBusy(false);
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  // On success the page moves on by itself: Login sees the new session, or the browser goes to Google.
  const run = async (action) => {
    setErrors({});
    setNotice(null);
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setErrors({ form: err.message });
      setBusy(false);
    }
  };

  // Supabase doesn't say whether the address already has an account, so neither does this message.
  if (confirmSent) return <p className="notice notice--success" role="status">Almost done. If {values.email.trim()} is new here, we’ve sent it a link to confirm your account. Please check your inbox and spam folder. Already have an account? Log in instead.</p>;

  return (
    <>
      <form onSubmit={submit} noValidate>
        {isSignup && <Field label="Parent’s full name" autoComplete="name" placeholder="Your name" {...field('fullName')} />}
        <Field label="Email" type="email" autoComplete="username" placeholder="you@example.com" {...field('email')} />
        <Field label="Password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} placeholder="••••••••" {...field('password')} />
        {isSignup && <Field label="Confirm password" type="password" autoComplete="new-password" placeholder="••••••••" {...field('confirm')} />}
        {!isSignup && <button type="button" className="link-button small" style={{ color: 'var(--orange-text)', alignSelf: 'flex-end' }} onClick={onForgot}>Forgot password?</button>}
        {errors.form && <p className="notice notice--error" role="alert">{errors.form}</p>}
        <button className="btn btn--navy btn--lg" disabled={busy}>{busy ? 'Please wait…' : isSignup ? `Create account & book for ₹${site.firstSessionPrice}` : 'Log in'}</button>
      </form>
      <div className="or">or</div>
      <button className="btn btn--line" style={{ minHeight: 48, fontSize: 15 }} disabled={busy} onClick={() => run(() => logInWithGoogle(next))}>Continue with Google</button>
      {isSignup && <p className="tiny faint" style={{ lineHeight: 1.5 }}>Aged 18–25? You can create your own account. By continuing you agree to our <PolicyLink policy="terms" /> and <PolicyLink policy="privacy" />.</p>}
    </>
  );
}

export default function Login() {
  const { user, loading, notice } = useAuth();
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'login' ? 'login' : 'signup');
  const next = safeNext(params.get('next'), mode === 'signup' ? '/book' : '/account');
  if (loading) return <Loading />;
  if (user) return <Navigate to={next} replace />;
  return (
    <div className="app">
      <title>Parent sign up or log in — first skill</title>
      <AuthHeader />
      <main className="container auth">
        <div className="auth__copy stack">
          <PhotoSlot label="Photo of a parent and child" />
          <h1>One account for your whole family.</h1>
          <p className="lead" style={{ maxWidth: 480 }}>Manage your children’s sessions, packages and payments in one place — and stay in step with their progress.</p>
          <ul className="plain stack" style={{ gap: 12, color: 'var(--ink)' }}>
            {BENEFITS.map(([icon, text]) => <li key={icon} className="row" style={{ flexWrap: 'nowrap' }}><IconTile name={icon} tint="#FFF1EA" color="#C2380F" size={36} iconSize={18} radius={10} />{text}</li>)}
          </ul>
        </div>
        <div className="card auth__card">
          {notice && <p className={`notice notice--${notice.kind}`} role="alert">{notice.text}</p>}
          {mode === 'forgot' ? <ForgotPassword next={next} onBack={() => setMode('login')} /> : (
            <>
              <div className="auth__tabs" role="group" aria-label="Account">
                <button aria-pressed={mode === 'signup'} onClick={() => setMode('signup')}>Create parent account</button>
                <button aria-pressed={mode === 'login'} onClick={() => setMode('login')}>Log in</button>
              </div>
              <AccountForm key={mode} mode={mode} next={next} onForgot={() => setMode('forgot')} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
