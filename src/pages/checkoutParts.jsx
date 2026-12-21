// Pieces shared by the session and package checkouts.
import { useState } from 'react';
import Async from '../components/Async.jsx';
import { PolicyLink } from '../components/Footer.jsx';
import { site } from '../config/site.js';
import { rupees } from '../lib/money.js';

const METHODS = [
  { id: 'upi', label: 'UPI', sub: 'GPay, PhonePe, Paytm' },
  { id: 'card', label: 'Card', sub: 'Debit or credit card' },
  { id: 'netbanking', label: 'Net banking', sub: 'All major banks' },
];

/** Payment choice, consents, and the progress of whatever `run` is given. */
export function usePayment() {
  const [method, setMethod] = useState('upi');
  const [guardian, setGuardian] = useState(false);
  const [policies, setPolicies] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async (task) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };
  return { method, setMethod, guardian, setGuardian, policies, setPolicies, ready: guardian && policies, busy, error, run };
}

export function PaymentOptions({ payment }) {
  return (
    <>
      <section className="card">
        <h2 className="card-title">Payment method</h2>
        <div className="auto-grid" role="group" aria-label="Payment method" style={{ '--min': '180px', '--gap': '10px' }}>
          {METHODS.map((m) => (
            <button key={m.id} type="button" className="choice" style={{ gap: 2 }} aria-pressed={payment.method === m.id} onClick={() => payment.setMethod(m.id)}>
              <span className="strong" style={{ fontSize: 15 }}>{m.label}</span>
              <span className="tiny muted">{m.sub}</span>
            </button>
          ))}
        </div>
        <p className="tiny faint">You’ll complete payment with Razorpay, our secure payment partner. We never see or store your card or bank details.</p>
      </section>
      <section className="stack" style={{ gap: 12, padding: '4px 4px 0' }} aria-label="Consent">
        <label className="check">
          <input type="checkbox" checked={payment.guardian} onChange={(e) => payment.setGuardian(e.target.checked)} />
          <span>I am the parent or legal guardian and consent to psychological sessions for my child (or I am 18+ and booking for myself).</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={payment.policies} onChange={(e) => payment.setPolicies(e.target.checked)} />
          <span>I have read the <PolicyLink policy="confidentiality" /> and the <PolicyLink policy="refunds" />.</span>
        </label>
      </section>
    </>
  );
}

/** `paid`: the money has arrived and only the booking is left to save. */
export function OrderSummary({ quote, payment, paid = false, onPay, errorAction }) {
  return (
    <aside className="card card--summary split__side">
      <h2 className="card-title">Order summary</h2>
      <Async state={quote}>
        {({ lines, total }) => (
          <>
            <div className="stack" style={{ gap: 12 }}>
              {lines.map((l) => (
                <div key={l.label} className="line-item">
                  <span style={{ color: 'var(--ink-2)' }}>{l.label}</span>
                  {l.amount != null && <span className={`nowrap ${l.amount < 0 ? 'save' : 'strong'}`}>{l.amount < 0 ? `− ${rupees(-l.amount)}` : rupees(l.amount)}</span>}
                </div>
              ))}
            </div>
            <div className="total"><span>{paid ? 'Paid' : 'Total to pay'}</span><span className="total__amount">{rupees(total)}</span></div>
            <p className="tiny faint">[Inclusive of applicable taxes]</p>
            {payment.error && <div className="notice notice--error stack stack--sm" role="alert"><span>{payment.error.message}</span>{errorAction?.(payment.error)}</div>}
            <button type="button" className="btn btn--navy btn--lg" disabled={!payment.ready || payment.busy || quote.loading} onClick={onPay}>
              {payment.busy ? (paid ? 'Saving your booking…' : 'Opening payment…') : paid ? 'Finish booking' : `Pay ${rupees(total)} securely`}
            </button>
            {!payment.ready && <p className="tiny" style={{ color: 'var(--brown)', textAlign: 'center' }}>Please tick both consent boxes to continue.</p>}
          </>
        )}
      </Async>
      <ul className="plain assurances assurances--ruled">
        <li>Secure, encrypted payment</li>
        <li>Instant confirmation on SMS &amp; email</li>
        <li>Free rescheduling up to {site.rescheduleNoticeHours} hours before</li>
      </ul>
    </aside>
  );
}
