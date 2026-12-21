import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/index.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Async from '../components/Async.jsx';
import Icon from '../components/Icon.jsx';
import Steps, { PACKAGE_STEPS } from '../components/Steps.jsx';
import { formatDay } from '../lib/dates.js';
import { packagePrice, rupees } from '../lib/money.js';
import { useAsync } from '../lib/useAsync.js';
import { OrderSummary, PaymentOptions, usePayment } from './checkoutParts.jsx';

function PackageForm({ recommendation: r }) {
  const { user } = useAuth();
  const payment = usePayment();
  const [tierId, setTierId] = useState(r.tierId);
  // The gateway sends the parent back to /checkout/confirmation?order=<id>.
  const pay = async () => {
    const consents = { guardian: payment.guardian, policies: payment.policies };
    const { paymentUrl } = await api.createOrder({ type: 'package', recommendationId: r.id, tierId, paymentMethod: payment.method, consents });
    window.location.assign(paymentUrl);
  };
  const quote = useAsync(() => api.quote({ type: 'package', recommendationId: r.id, tierId }), [r.id, tierId]);
  const recommended = r.program.tiers.find((t) => t.id === r.tierId);
  return (
    <>
      <div className="stack stack--sm">
        <h1 className="page-title page-title--step">Buy {r.child.firstName}’s package</h1>
        <p className="lead lead--sm">Your psychologist’s recommendation and your details are already filled in. Choose a package and pay.</p>
      </div>
      <div className="split">
        <div className="split__main stack">
          <section className="card card--peach" style={{ flexDirection: 'row', gap: 18 }}>
            <span className="avatar" style={{ '--size': '52px', '--tint': '#E6DDF0' }} aria-hidden="true">{r.psychologist.initials}</span>
            <div className="stack" style={{ gap: 10 }}>
              <p className="recommend-by">Recommended by {r.psychologist.name}</p>
              <p style={{ fontSize: 17, lineHeight: 1.55 }}>After {r.child.firstName}’s first session on {formatDay(r.firstSessionDate)}, {r.psychologist.name} recommends the <strong>{recommended.name.toLowerCase()} package</strong> for {r.program.name}.</p>
              <p className="quote">“{r.note}”</p>
            </div>
          </section>
          <section className="card">
            <h2 className="card-title">Choose your package</h2>
            <div className="auto-grid" role="group" aria-label="Package" style={{ '--min': '210px', '--gap': '12px' }}>
              {r.program.tiers.map((t) => {
                const { price, total } = packagePrice(t, r.psychologist.fee);
                return (
                  <button key={t.id} type="button" className="choice" style={{ padding: 18, gap: 8 }} aria-pressed={t.id === tierId} onClick={() => setTierId(t.id)}>
                    {t.id === r.tierId && <span className="tag tag--navy tag--mini">Recommended</span>}
                    <span style={{ fontWeight: 700 }}>{t.name} package</span>
                    <span className="tiny muted">{t.childSessions} child + {t.parentSessions} parent sessions</span>
                    <span className="tiny"><s className="strike">{rupees(price)}</s> · <span className="save">{t.discountPct}% off</span></span>
                    <span className="choice__total">{rupees(total)}</span>
                  </button>
                );
              })}
            </div>
            <p className="row small" style={{ gap: 10, flexWrap: 'nowrap', color: 'var(--ink-2)' }}>
              <Icon name="calendar" size={18} color="#C2380F" />
              <span>After payment, choose a weekly slot from {r.psychologist.name}’s calendar ({r.psychologist.availabilityText}).</span>
            </p>
          </section>
          <section className="card">
            <div className="row row--between"><h2 className="card-title">Details from your account</h2><Link to={`/account/profile?child=${r.child.id}`} className="accent-link accent-link--strong">Update</Link></div>
            <dl className="facts">
              <div><dt>Child</dt><dd>{r.child.firstName}, {r.child.age} years</dd></div>
              <div><dt>Psychologist</dt><dd>{r.psychologist.name} · {rupees(r.psychologist.fee)}/session</dd></div>
              <div><dt>Parent</dt><dd>{user.fullName}{user.relationship && ` (${user.relationship})`}</dd></div>
              <div><dt>Mobile · Email</dt><dd>{[user.mobile, user.email].filter(Boolean).join(' · ')}</dd></div>
            </dl>
          </section>
          <PaymentOptions payment={payment} />
        </div>
        <OrderSummary quote={quote} payment={payment} onPay={() => payment.run(pay)} />
      </div>
    </>
  );
}

export default function PackageCheckout() {
  const { id } = useParams();
  const state = useAsync(() => api.recommendation(id), [id]);
  return (
    <div className="container flow">
      <title>Buy package — first skill</title>
      <Steps labels={PACKAGE_STEPS} current={1} />
      <Async state={state}>{(recommendation) => <PackageForm recommendation={recommendation} />}</Async>
    </div>
  );
}
