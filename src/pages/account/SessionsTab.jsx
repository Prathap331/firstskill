import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/index.js';
import Async from '../../components/Async.jsx';
import Icon from '../../components/Icon.jsx';
import { formatDay } from '../../lib/dates.js';
import { useAsync } from '../../lib/useAsync.js';
import { useAccount } from './AccountLayout.jsx';
import { DateTile, sessionTime } from './HomeTab.jsx';
import { GoalsCard, TodoCard } from './planCards.jsx';
import { RescheduleButton, WeeklySlotDialog } from './sessionDialogs.jsx';

function Sessions({ data, child, reload }) {
  const [booking, setBooking] = useState(false);
  const { upcoming, completed, package: pkg, goals, todos } = data;
  return (
    <div className="stack">
      <section className="card card--flat" style={{ gap: 4 }}>
        <div className="row row--between" style={{ marginBottom: 10 }}>
          <h2 className="card-title">Upcoming</h2>
          {/* Sessions already paid for in a package are scheduled here; anything else is a new booking. */}
          {pkg?.childSessionsUnscheduled > 0
            ? <button className="link-button accent-link accent-link--strong" onClick={() => setBooking(true)}>+ Book a session</button>
            : <Link to={`/book?child=${child.id}`} className="accent-link accent-link--strong">+ Book a session</Link>}
        </div>
        {upcoming.length === 0 && <p className="text muted">No upcoming sessions.</p>}
        {upcoming.map((s) => (
          <div key={s.id} className="list-row">
            <DateTile value={s.startsAt} />
            <span className="list-row__text"><strong>{s.label} · {formatDay(s.startsAt)}, {sessionTime(s)}</strong><span>{[s.psychologist.name, s.helpWith, 'Online'].filter(Boolean).join(' · ')}</span></span>
            <RescheduleButton session={s} onDone={reload} />
          </div>
        ))}
      </section>
      <section className="card card--flat" style={{ gap: 4 }}>
        <h2 className="card-title" style={{ marginBottom: 10 }}>Completed</h2>
        {completed.length === 0 && <p className="text muted">No completed sessions yet.</p>}
        {completed.map((s) => (
          <div key={s.id} className="list-row list-row--tight">
            <span className="tick" style={{ '--size': '32px' }}><Icon name="check" size={16} width={3} /></span>
            <span className="list-row__text"><strong>{s.label} · {formatDay(s.startsAt)}, {sessionTime(s)}</strong><span>{[s.psychologist.name, s.helpWith].filter(Boolean).join(' · ')}</span></span>
          </div>
        ))}
      </section>
      <TodoCard todos={todos} />
      <GoalsCard goals={goals} childName={child.firstName} />
      {booking && <WeeklySlotDialog pkg={pkg} childName={child.firstName} onClose={() => setBooking(false)} onDone={() => { setBooking(false); reload(); }} />}
    </div>
  );
}

export default function SessionsTab() {
  const { child } = useAccount();
  const state = useAsync(() => api.childSessions(child.id), [child.id]);
  return <Async state={state}>{(data) => <Sessions data={data} child={child} reload={state.reload} />}</Async>;
}
