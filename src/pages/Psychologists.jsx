import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/index.js';
import Async from '../components/Async.jsx';
import PhotoSlot from '../components/PhotoSlot.jsx';
import { site } from '../config/site.js';
import { programs } from '../content/programs.js';
import { rupees } from '../lib/money.js';
import { useAsync } from '../lib/useAsync.js';

const BADGES = ['RCI-registered', 'Background verified', 'Trained in child protection', 'Regular clinical supervision'];

function Profile({ person: p }) {
  const names = programs.filter((x) => p.programIds.includes(x.id)).map((x) => x.name);
  const details = [
    ...p.metrics.map((m) => [m.label, m.value]),
    ['Programs', names.join(' · ')],
    ['Languages', p.languages.join(', ')],
    ['Qualifications & training', p.training.join(' · ')],
  ].filter(([, value]) => value);
  return (
    <article className="profile" id={p.id}>
      <PhotoSlot src={p.photo} label={`Portrait of ${p.name}`} />
      <div className="profile__body">
        <div className="stack" style={{ gap: 6 }}>
          <h2>{p.name}</h2>
          {p.qualification && <p className="muted">{p.qualification}</p>}
        </div>
        {p.bio && <p style={{ lineHeight: 1.7, color: 'var(--ink)', whiteSpace: 'pre-line' }}>{p.bio}</p>}
        <dl className="auto-grid" style={{ '--min': '220px', '--gap': '20px', fontSize: 15 }}>
          {details.map(([label, value]) => <div key={label}><dt className="tiny faint">{label}</dt><dd style={{ marginTop: 8, lineHeight: 1.5 }}>{value}</dd></div>)}
        </dl>
        <div className="profile__foot">
          <div className="stack stack--xs">
            {p.fee != null && <p className="profile__fee">{rupees(p.fee)} <span>per session</span></p>}
            <p className="small" style={{ color: 'var(--orange-text)' }}>First session for new families: ₹{site.firstSessionPrice}</p>
          </div>
          <Link to={`/book?psychologist=${p.id}`} className="btn btn--navy">See calendar &amp; book</Link>
        </div>
      </div>
    </article>
  );
}

function ProfileList({ people }) {
  const { hash } = useLocation();
  // Profiles arrive after the page does, so jump to a linked one once it exists.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  if (!people.length) return <p className="text muted">Our psychologists’ profiles will appear here soon.</p>;
  return <div className="stack" style={{ gap: 32 }}>{people.map((p) => <Profile key={p.id} person={p} />)}</div>;
}

export default function Psychologists() {
  const state = useAsync(api.psychologists);
  return (
    <>
      <title>Our psychologists — first skill</title>
      <section className="container intro">
        <p className="eyebrow eyebrow--teal">Our psychologists</p>
        <h1 className="page-title">Experienced specialists who understand children, teens and young adults.</h1>
        <p className="lead">Read each psychologist’s background, experience and approach. Every psychologist sets their own fee and keeps their own calendar.</p>
        <div className="row" style={{ gap: 10 }}>{BADGES.map((b) => <span key={b} className="tag tag--plain">{b}</span>)}</div>
      </section>
      <section className="container" style={{ paddingBlock: '16px 96px' }}>
        <Async state={state}>{(people) => <ProfileList people={people} />}</Async>
      </section>
    </>
  );
}
