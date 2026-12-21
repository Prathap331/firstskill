import { useState } from 'react';
import { api } from '../../api/index.js';
import Async from '../../components/Async.jsx';
import Icon from '../../components/Icon.jsx';
import { formatDate } from '../../lib/dates.js';
import { rupees } from '../../lib/money.js';
import { useAsync } from '../../lib/useAsync.js';
import { useAccount } from './AccountLayout.jsx';

async function downloadReceipt(orderId) {
  const blob = await api.receipt(orderId);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `first-skill-receipt-${orderId}.${blob.type.includes('pdf') ? 'pdf' : 'txt'}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PaymentsTab() {
  const { child } = useAccount();
  const [error, setError] = useState(null);
  const state = useAsync(() => api.childPayments(child.id), [child.id]);
  const receipt = (orderId) => {
    setError(null);
    downloadReceipt(orderId).catch((e) => setError(e.message));
  };
  return (
    <Async state={state}>
      {({ package: pkg, payments }) => (
        <div className="stack">
          {pkg && (
            <section className="card card--flat">
              <div className="row row--between"><h2 className="card-title">{pkg.name}</h2><span className="tag tag--green">Active · valid till {formatDate(pkg.validUntil)}</span></div>
              <p className="text muted">{pkg.programName} · {pkg.childSessions} child + {pkg.parentSessions} parent sessions</p>
              <div className="ruled stack" style={{ gap: 8 }}>
                <div className="line-item"><span className="muted">Price</span><span>{rupees(pkg.price)}</span></div>
                <div className="line-item"><span className="muted">Discount</span><span style={{ color: 'var(--green)' }}>− {rupees(pkg.discount)}</span></div>
                <div className="line-item" style={{ fontWeight: 700 }}><span>Paid</span><span>{rupees(pkg.paid)}</span></div>
              </div>
            </section>
          )}
          <section className="card card--flat" style={{ gap: 4 }}>
            <h2 className="card-title" style={{ marginBottom: 10 }}>Payment history</h2>
            {error && <p className="notice notice--error" role="alert">{error}</p>}
            {payments.length === 0 && <p className="text muted">No payments yet.</p>}
            {payments.map((p) => (
              <div key={p.orderId} className="list-row">
                <span className="list-row__text"><strong>{p.item}</strong><span>{formatDate(p.date)} · {p.method}</span></span>
                <span style={{ fontWeight: 700 }}>{rupees(p.amount)}</span>
                <button className="btn btn--line" aria-label={`Download receipt for ${p.item}`} onClick={() => receipt(p.orderId)}><Icon name="download" size={16} width={2} />Receipt</button>
              </div>
            ))}
          </section>
        </div>
      )}
    </Async>
  );
}
