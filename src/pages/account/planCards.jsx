import { IconTile } from '../../components/Icon.jsx';

const TODO_STYLE = {
  plan: ['package', '#FFE3D6'],
  session: ['clock', '#FFE3D6'],
  note: ['note', '#E6DDF0'],
  home_practice: ['check', '#E7F3EA'],
};

/** Homework from the counsellor that isn't finished yet. */
export function TodoCard({ todos }) {
  return (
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
  );
}

/** The goals the counsellor shares, with how far along each one is. */
export function GoalsCard({ goals, childName }) {
  return (
    <section className="card card--flat card--peach">
      <h2 className="card-title">Goals for {childName}</h2>
      {goals.length === 0 && <p className="text muted">Goals are set together with your psychologist and will appear here.</p>}
      {goals.map((g) => (
        <div key={g.id} className="stack" style={{ gap: 8 }}>
          <div className="row row--between" style={{ flexWrap: 'nowrap' }}><span className="goal">{g.title}</span><strong className="small">{g.percent}%</strong></div>
          <div className="progress" role="progressbar" aria-label={g.title} aria-valuenow={g.percent} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${g.percent}%` }} /></div>
          {(g.forParent || g.by) && <span className="small muted">{[g.forParent && 'A goal for you as a parent', g.by && `Target: ${g.by}`].filter(Boolean).join(' · ')}</span>}
        </div>
      ))}
    </section>
  );
}
