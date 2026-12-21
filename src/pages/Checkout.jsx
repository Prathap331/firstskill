import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client.js';
import { api } from '../api/index.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Async from '../components/Async.jsx';
import Field from '../components/Field.jsx';
import Steps, { SESSION_STEPS } from '../components/Steps.jsx';
import { site } from '../config/site.js';
import { MODES, RELATIONSHIPS, SELF } from '../content/labels.js';
import { formatDay, formatTime } from '../lib/dates.js';
import { payWithRazorpay, prepareRazorpay, razorpayOrderId } from '../lib/razorpay.js';
import { bookingDraft, unbookedPayment } from '../lib/storage.js';
import { useAsync } from '../lib/useAsync.js';
import { isEmail, isMobile } from '../lib/validation.js';
import { OrderSummary, PaymentOptions, usePayment } from './checkoutParts.jsx';

function validate(parent, childAge) {
  const errors = {};
  if (!parent.fullName.trim()) errors.fullName = 'Enter your full name.';
  if (!isMobile(parent.mobile)) errors.mobile = 'Enter a 10-digit Indian mobile number.';
  if (!isEmail(parent.email)) errors.email = 'Enter a valid email address.';
  if (parent.relationship === SELF && childAge < 18) errors.relationship = 'You need to be 18 or older to book for yourself. Please ask a parent or guardian to book.';
  return errors;
}

function CheckoutForm({ draft, programs, psychologists, user }) {
  const navigate = useNavigate();
  const payment = usePayment();
  const formRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [paid, setPaid] = useState(() => {
    const saved = unbookedPayment.get();
    return saved?.userId === user.id ? saved : null;
  });
  const [parent, setParent] = useState({
    fullName: user.fullName ?? '', relationship: user.relationship || RELATIONSHIPS[0], mobile: user.mobile ?? '', email: user.email ?? '',
  });
  const quote = useAsync(() => api.quote({ type: 'session', psychologistId: draft.psychologistId, childId: draft.child.id }));
  const psychologist = psychologists.find((p) => p.id === draft.psychologistId);
  const program = programs.find((p) => p.id === draft.programId);
  const childName = draft.child.firstName || 'Your child';

  useEffect(() => {
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [errors]);

  const field = (name) => ({
    value: parent[name],
    error: errors[name],
    onChange: (e) => {
      setParent({ ...parent, [name]: e.target.value });
      if (errors[name]) setErrors({ ...errors, [name]: undefined });
    },
  });
  const takePayment = async () => {
    const rupees = quote.data.total;
    await prepareRazorpay();
    const orderId = razorpayOrderId(await api.createPaymentOrder(rupees, user.id), rupees);
    const receipt = { ...(await payWithRazorpay({ orderId, rupees, parent, method: payment.method })), userId: user.id };
    unbookedPayment.set(receipt);
    setPaid(receipt);
    return receipt;
  };
  const payAndBook = async () => {
    const { paymentId } = paid ?? (await takePayment());
    try {
      await api.createBooking({ draft, program, psychologist, userId: user.id });
    } catch (e) {
      throw new ApiError(e.status, e.code, `Your payment went through, but we couldn’t save your booking. Press “Finish booking” to try again. You won’t be charged twice. Payment ID: ${paymentId}${import.meta.env.DEV ? ` [Developer: ${e.message}]` : ''}`);
    }
    unbookedPayment.clear();
    bookingDraft.clear();
    const order = { type: 'session', status: 'paid', paymentId, childName: draft.child.firstName, psychologistName: psychologist.name, startsAt: draft.startsAt, mode: draft.mode };
    navigate('/checkout/confirmation', { replace: true, state: { order } });
  };
  const pay = () => {
    const found = validate(parent, draft.child.age);
    setErrors(found);
    if (Object.keys(found).length === 0) payment.run(payAndBook);
  };

  // The saved choice can go out of date, for example when a psychologist is removed.
  if (!psychologist || !program) return <Navigate to="/book" replace />;
  return (
    <div className="split">
      <div className="split__main stack">
        <section className="card">
          <div className="row row--between"><h2 className="card-title">Session details</h2><EditLink label="Edit session details" draft={draft} /></div>
          <dl className="facts">
            <div><dt>Concern</dt><dd>{program.name}</dd></div>
            <div><dt>Psychologist</dt><dd>{psychologist.name}</dd></div>
            <div><dt>Date &amp; time</dt><dd>{formatDay(draft.startsAt)} · {formatTime(draft.startsAt)}</dd></div>
            <div><dt>Mode</dt><dd>{MODES[draft.mode]} · {site.sessionMinutes} min</dd></div>
          </dl>
        </section>
        <section className="card card--peach">
          <div className="row row--between"><h2 className="card-title">About your child</h2><EditLink label="Edit child details" draft={draft} /></div>
          <dl className="facts">
            <div><dt>Name &amp; age</dt><dd>{childName}, {draft.child.age} years</dd></div>
            <div><dt>Going on for</dt><dd>{draft.duration}</dd></div>
            <div><dt>Seen a psychologist before</dt><dd>{draft.seenBefore ? 'Yes' : 'No'}</dd></div>
          </dl>
          <div className="stack" style={{ gap: 8 }}>
            <p className="tiny faint">What you’ve noticed</p>
            <div className="pills">{(draft.signs.length ? draft.signs : ['Not specified']).map((s) => <span key={s} className="tag">{s}</span>)}</div>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            <p className="tiny faint">Your concerns</p>
            <p className="quote">{draft.description || 'No details added. You can share more with the psychologist at the first session.'}</p>
          </div>
        </section>
        <section className="card" ref={formRef}>
          <h2 className="card-title">Parent or guardian details</h2>
          <div className="auto-grid" style={{ '--gap': '12px' }}>
            <Field label="Full name" autoComplete="name" placeholder="Your full name" {...field('fullName')} />
            <Field label="Relationship to child" as="select" {...field('relationship')}>
              {RELATIONSHIPS.map((r) => <option key={r}>{r}</option>)}
              <option value={SELF}>I’m 18+ and booking for myself</option>
            </Field>
            <Field label="Mobile number" type="tel" autoComplete="tel" placeholder="+91" {...field('mobile')} />
            <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" {...field('email')} />
          </div>
        </section>
        <PaymentOptions payment={payment} />
      </div>
      <OrderSummary quote={quote} payment={payment} paid={Boolean(paid)} onPay={pay} errorAction={(e) => e.status === 409 && <EditLink label="Choose another time" text="Choose another time" draft={draft} />} />
    </div>
  );
}

function EditLink({ label, text = 'Edit', draft }) {
  return <Link to={draft.child.id ? `/book?child=${draft.child.id}` : '/book'} aria-label={label} className="accent-link accent-link--strong">{text}</Link>;
}

export default function Checkout() {
  const { user } = useAuth();
  const [draft] = useState(bookingDraft.get);
  const state = useAsync(() => Promise.all([api.programs(), api.psychologists()]));
  if (!draft?.startsAt) return <Navigate to="/book" replace />;
  return (
    <div className="container flow">
      <title>Checkout — first skill</title>
      <Steps labels={SESSION_STEPS} current={1} />
      <div className="stack stack--sm">
        <h1 className="page-title page-title--step">Review and confirm your booking</h1>
        <p className="lead lead--sm">Please check everything below before you pay. You can go back and change any detail.</p>
      </div>
      <Async state={state}>{([programs, psychologists]) => <CheckoutForm draft={draft} programs={programs} psychologists={psychologists} user={user} />}</Async>
    </div>
  );
}
