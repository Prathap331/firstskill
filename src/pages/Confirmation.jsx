import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { api } from '../api/index.js';
import Icon from '../components/Icon.jsx';
import Steps, { PACKAGE_STEPS, SESSION_STEPS } from '../components/Steps.jsx';
import { MODES } from '../content/labels.js';
import { formatDay, formatTime } from '../lib/dates.js';

const POLL_MS = 2000;
const MAX_POLLS = 30;

/** Packages: only the backend knows whether the money arrived, so ask it until the order settles. */
function useOrder(id) {
  const [state, setState] = useState({ order: null, error: null, slow: false });
  useEffect(() => {
    if (!id) return undefined;
    let timer;
    let active = true;
    let polls = 0;
    const check = async () => {
      try {
        const order = await api.order(id);
        if (!active) return;
        polls += 1;
        const waiting = order.status === 'pending';
        setState({ order, error: null, slow: waiting && polls >= MAX_POLLS });
        if (waiting && polls < MAX_POLLS) timer = setTimeout(check, POLL_MS);
      } catch (error) {
        if (active) setState({ order: null, error, slow: false });
      }
    };
    check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id]);
  return state;
}

function Message({ title, children, to, action }) {
  return (
    <section className="card confirm" role="status">
      <h1>{title}</h1>
      <p className="lead lead--sm">{children}</p>
      {to && <Link to={to} className="btn btn--navy btn--lg">{action}</Link>}
    </section>
  );
}

function Paid({ order: o }) {
  const child = o.childName || 'Your child';
  const isPackage = o.type === 'package';
  const next = isPackage
    ? [`Pick a regular weekly slot from ${o.psychologistName}’s calendar in your account.`, 'Parent sessions are scheduled with you separately.', 'Track sessions, notes and progress in My account.']
    : ['You’ll get a short intake form to fill in before the session.', 'Arrive 10 minutes early, or join online from the link we send.', 'After the session, the psychologist will share a recommended plan with you.'];
  return (
    <section className="card confirm">
      <span className="tick" style={{ '--size': '64px' }}><Icon name="check" size={32} width={2.4} /></span>
      <h1>{isPackage ? 'Package activated' : 'You’re all set'}</h1>
      {isPackage ? (
        <p className="lead lead--sm">{child}’s <strong>{o.packageName.toLowerCase()}</strong> with {o.psychologistName} is active — {o.childSessions} child + {o.parentSessions} parent sessions. We’ve sent the receipt to your mobile and email.</p>
      ) : (
        <p className="lead lead--sm">{child}’s session with {o.psychologistName} is on <strong>{formatDay(o.startsAt)} at {formatTime(o.startsAt)}</strong> ({MODES[o.mode].toLowerCase()}). Your payment ID is {o.paymentId}.</p>
      )}
      <div className="confirm__next">
        <strong style={{ fontFamily: 'var(--display)', fontSize: 17 }}>What happens next</strong>
        <ol>{next.map((n) => <li key={n}>{n}</li>)}</ol>
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <Link to="/account" className="btn btn--navy btn--lg">Go to my account</Link>
        <Link to="/" className="btn btn--outline btn--lg">Back to home</Link>
      </div>
    </section>
  );
}

export default function Confirmation() {
  const [params] = useSearchParams();
  const id = params.get('order');
  const booked = useLocation().state?.order; // A session, handed over by the checkout.
  const { order: found, error, slow } = useOrder(booked ? null : id);
  const order = booked ?? found;
  if (!order && !id) return <Navigate to="/" replace />;
  const paid = order?.status === 'paid';
  const retryUrl = order?.type === 'package' ? '/account' : '/checkout';
  return (
    <div className="container flow">
      <title>Booking confirmation — first skill</title>
      <Steps labels={order?.type === 'package' ? PACKAGE_STEPS : SESSION_STEPS} current={paid ? 2 : 1} />
      {paid && <Paid order={order} />}
      {error && <Message title="We couldn’t check your booking" to="/" action="Back to home">{error.message} If you’ve been charged, please don’t pay again — contact us and we’ll sort it out.</Message>}
      {order?.status === 'failed' && <Message title="Payment didn’t go through" to={retryUrl} action="Try again">Your booking isn’t confirmed yet. Any amount taken will be returned by your bank.</Message>}
      {!paid && !error && order?.status !== 'failed' && (
        <Message title="Confirming your payment…">{slow ? 'This is taking longer than usual. Please don’t pay again. We’ll message you as soon as it’s confirmed.' : 'Please keep this page open for a moment.'}</Message>
      )}
    </div>
  );
}
