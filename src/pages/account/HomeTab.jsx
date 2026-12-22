import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/index.js';
import Async from '../../components/Async.jsx';
import { IconTile } from '../../components/Icon.jsx';
import { site } from '../../config/site.js';
import { MODES } from '../../content/labels.js';
import { dayOfMonth, formatDay, formatTime, monthShort } from '../../lib/dates.js';
import { packagePrice, rupees } from '../../lib/money.js';
import { useAsync } from '../../lib/useAsync.js';
import { useAccount } from './AccountLayout.jsx';
import { RescheduleButton, WeeklySlotDialog } from './sessionDialogs.jsx';

const TODO_STYLE = {
  plan: ['package', '#FFE3D6'],
  session: ['clock', '#FFE3D6'],
  note: ['note', '#E6DDF0'],
  home_practice: ['check', '#E7F3EA'],
};
const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapsQuery)}`;

/** "5:00 pm – 5:50 pm", or the start alone when the booking has no end time. */
export const sessionTime = (s) => [s.startsAt, s.endsAt].filter(Boolean).map(formatTime).join(' – ');

export function DateTile({ value }) {
  return <span className="date-tile" aria-hidden="true"><span className="date-tile__month">{monthShort(value)}</span><span className="date-tile__day">{dayOfMonth(value)}</span></span>;
}

function Recommendation({ rec }) {
  const tier = rec.program.tiers.find((t) => t.id === rec.tierId);
  const { price, total } = packagePrice(tier, rec.psychologist.fee);
  return (
    <section className="card plan">
      <div className="row" style={{ gap: 14, flexWrap: 'nowrap' }}>
        <IconTile name="package" tint="#EB4D22" size={48} iconSize={24} />
        <div className="stack" style={{ gap: 2 }}>
          <p className="recommend-by">Recommended by {rec.psychologist.name}</p>
          <h2 className="plan__name">{tier.name} package · {tier.childSessions} child + {tier.parentSessions} parent sessions</h2>
        </div>
      </div>
      <p className="text">“{rec.note}”</p>
      <div className="row row--between">
        <span className="text"><s className="strike">{rupees(price)}</s> <strong className="choice__total">{rupees(total)}</strong> <span className="save">{tier.discountPct}% off</span></span>
        <Link to={`/checkout/package/${rec.id}`} className="btn btn--navy">Review &amp; buy package →</Link>
      </div>
    </section>
  );
}

function NextSession({ session: s, onChange }) {
  const [message, setMessage] = useState(null);
  const join = async () => {
    try {
      const { url } = await api.joinSession(s.id);
      window.location.assign(url);
    } catch (e) {
      setMessage(e.message);
    }
  };
  return (
    <section className="next">
      <div className="row" style={{ gap: 16, flexWrap: 'nowrap' }}>
        <DateTile value={s.startsAt} />
        <div className="stack stack--xs">
          <h2 className="next__label">Next session</h2>
          <p className="next__when">{formatDay(s.startsAt)}, {sessionTime(s)}</p>
          <p className="next__who">{[`${s.label} with ${s.psychologist.name}`, s.helpWith, MODES[s.mode]].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <div className="row" style={{ gap: 10 }}>
        {s.mode === 'online' ? <button className="btn btn--orange" onClick={join}>Join online</button> : <a className="btn btn--orange" href={directionsUrl} target="_blank" rel="noreferrer">Get directions</a>}
        <RescheduleButton session={s} onDone={onChange} className="btn btn--ghost-dark" />
      </div>
      {message && <p className="next__message" role="alert">{message}</p>}
    </section>
  );
}

function PackageCard({ pkg, recommendation, psychologistHint }) {
  if (!pkg) {
    return (
      <section className="card card--flat">
        <div className="row row--between"><h2 className="card-title">Package</h2><span className="small muted">None yet</span></div>
        <p className="text">{recommendation ? 'Not bought yet. Review the recommended plan above to get started.' : `No package yet. After the first session, ${psychologistHint} will suggest a plan.`}</p>
      </section>
    );
  }
  const total = pkg.childSessions + pkg.parentSessions;
  return (
    <section className="card card--flat">
      <div className="row row--between"><h2 className="card-title">Package</h2><span className="small muted">{pkg.name}</span></div>
      <div className="progress" role="progressbar" aria-label="Sessions done" aria-valuenow={pkg.sessionsDone} aria-valuemin={0} aria-valuemax={total}><div style={{ width: `${(pkg.sessionsDone / total) * 100}%` }} /></div>
      <p className="text"><strong>{pkg.sessionsDone} of {total}</strong> sessions done · {total - pkg.sessionsDone} left</p>
    </section>
  );
}

function Overview({ data, child, reload }) {
  const [choosing, setChoosing] = useState(false);
  const { recommendation, nextSession, package: pkg, todos } = data;
  const needsSlot = !nextSession && pkg?.childSessionsUnscheduled > 0;
  return (
    <div className="stack">
      {recommendation && <Recommendation rec={recommendation} />}
      {nextSession ? <NextSession key={nextSession.startsAt} session={nextSession} onChange={reload} /> : (
        <section className="card card--grey" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="stack" style={{ gap: 2 }}>
            <h2 style={{ font: '700 16px var(--body)' }}>No session booked yet</h2>
            <p className="small muted">{needsSlot ? `Choose a regular weekly time for ${child.firstName}’s sessions.` : recommendation ? `Buy the recommended package to schedule ${child.firstName}’s sessions.` : `Book ${child.firstName}’s next session when you’re ready.`}</p>
          </div>
          {needsSlot && <button className="btn btn--navy" onClick={() => setChoosing(true)}>Choose weekly slot</button>}
          {!needsSlot && !recommendation && <Link to={`/book?child=${child.id}`} className="btn btn--navy">Book a session</Link>}
        </section>
      )}
      <section className="card card--flat" style={{ gap: 4 }}>
        <h2 className="card-title" style={{ marginBottom: 10 }}>To do</h2>
        {todos.length === 0 && <p className="text muted">Nothing to do right now.</p>}
        {todos.map((t) => {
          const [icon, tint] = TODO_STYLE[t.type] ?? TODO_STYLE.note;
          return (
            <div key={t.id} className="list-row list-row--tight">
              <IconTile name={icon} tint={tint} size={40} iconSize={20} radius={12} />
              <span className="list-row__text"><strong>{t.title}</strong><span>{t.text}</span></span>
            </div>
          );
        })}
      </section>
      <PackageCard pkg={pkg} recommendation={recommendation} psychologistHint={nextSession?.psychologist.name ?? 'your psychologist'} />
      {choosing && <WeeklySlotDialog pkg={pkg} childName={child.firstName} onClose={() => setChoosing(false)} onDone={() => { setChoosing(false); reload(); }} />}
    </div>
  );
}

export default function HomeTab() {
  const { child } = useAccount();
  const state = useAsync(() => api.childOverview(child.id), [child.id]);
  return <Async state={state}>{(data) => <Overview data={data} child={child} reload={state.reload} />}</Async>;
}
