import { api } from '../../api/index.js';
import Async from '../../components/Async.jsx';
import Icon from '../../components/Icon.jsx';
import { formatDate } from '../../lib/dates.js';
import { useAsync } from '../../lib/useAsync.js';
import { useAccount } from './AccountLayout.jsx';

export default function ProgressTab() {
  const { child } = useAccount();
  const state = useAsync(() => api.childProgress(child.id), [child.id]);
  return (
    <Async state={state}>
      {({ goals, notes }) => (
        <div className="stack">
          <section className="card card--flat card--peach">
            <h2 className="card-title">Goals for {child.firstName}</h2>
            {goals.length === 0 ? <p className="text muted">Goals are set together with your psychologist and will appear here.</p> : <ul className="plain stack" style={{ gap: 12 }}>{goals.map((g) => <li key={g} className="goal">{g}</li>)}</ul>}
          </section>
          <p className="small muted" style={{ lineHeight: 1.6 }}>Notes are summaries your psychologist shares with parents. What your child says in sessions stays private unless there’s a safety concern.</p>
          {notes.length === 0 && <p className="card card--grey muted">Notes will appear here after {child.firstName}’s first session.</p>}
          {notes.map((n) => (
            <article key={n.id} className="card card--flat">
              <div className="row row--between"><h3 style={{ font: '700 18px var(--display)' }}>{n.title}</h3><span className="small faint">{formatDate(n.date)} · {n.psychologistName}</span></div>
              <p className="text" style={{ color: 'var(--ink)' }}>{n.summary}</p>
              {n.tryAtHome.length > 0 && (
                <div className="ruled stack" style={{ gap: 8 }}>
                  <h4 className="small" style={{ fontWeight: 700 }}>Try at home</h4>
                  <ul className="plain stack" style={{ gap: 8 }}>
                    {n.tryAtHome.map((t) => <li key={t} className="text row" style={{ gap: 10, flexWrap: 'nowrap', alignItems: 'flex-start' }}><span style={{ marginTop: 2 }}><Icon name="check" size={18} color="#106830" width={2.4} /></span>{t}</li>)}
                  </ul>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </Async>
  );
}
