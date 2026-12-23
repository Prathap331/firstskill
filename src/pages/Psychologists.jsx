import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/index.js';
import { timesByDay } from '../api/psychologists.js';
import Async from '../components/Async.jsx';
import { IconTile } from '../components/Icon.jsx';
import PhotoSlot from '../components/PhotoSlot.jsx';
import { site } from '../config/site.js';
import { programs } from '../content/programs.js';
import { rupees } from '../lib/money.js';
import { useAsync } from '../lib/useAsync.js';

const BADGES = ['RCI-registered', 'Background verified', 'Trained in child protection', 'Regular clinical supervision'];

// A metric's icon follows what it measures. Others take the next unused icon. Tints go in order.
const METRIC_ICONS = [[/year|experience/i, 'clock'], [/case|client|child/i, 'folder'], [/parent|famil/i, 'family'], [/age/i, 'person']];
const TINTS = ['#FCE3D6', '#E6DDF0', '#D9EEF6', '#E8F3D9'];
function withIcons(metrics) {
  const spare = ['clock', 'folder', 'family', 'person', 'star', 'chart'];
  const picked = metrics.map((m) => METRIC_ICONS.find(([test]) => test.test(m.label))?.[1]);
  const left = spare.filter((name) => !picked.includes(name));
  return metrics.map((m, i) => ({ ...m, icon: picked[i] ?? left.shift() ?? 'star', tint: TINTS[i % TINTS.length] }));
}

const WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const minutesOf = (time) => {
  const [, h, m = '0', half] = String(time).trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap]m)?$/i) ?? [];
  if (!h) return null;
  return ((half ? (Number(h) % 12) + (half.toLowerCase() === 'pm' ? 12 : 0) : Number(h)) * 60) + Number(m);
};
const clock = (mins) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return { text: `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}`, half: h < 12 ? 'am' : 'pm' };
};

/** A list of slots, or { "monday": ["16:00", "17:00"], … } -> "Mon, Wed, Fri · 4–6 pm". Sessions are taken to last up to an hour. */
function availabilityText(availability) {
  const byDay = Object.fromEntries(Object.entries(timesByDay(availability)).map(([key, times]) => [key.trim().toLowerCase().slice(0, 3), times]));
  const days = WEEK.map((day) => {
    const starts = (Array.isArray(byDay[day.slice(0, 3)]) ? byDay[day.slice(0, 3)] : []).map(minutesOf).filter((x) => x != null);
    return starts.length ? { day, from: Math.min(...starts), to: Math.max(...starts) + 60 } : null;
  }).filter(Boolean);
  if (!days.length) return '';
  const names = days.length === 7 ? 'Every day' : days.map((d) => d.day[0].toUpperCase() + d.day.slice(1, 3)).join(', ');
  const same = days.every((d) => d.from === days[0].from && d.to === days[0].to);
  if (!same) return names;
  const [a, b] = [clock(days[0].from), clock(days[0].to)];
  return `${names} · ${a.half === b.half ? a.text : `${a.text} ${a.half}`}–${b.text} ${b.half}`;
}

function Profile({ person: p }) {
  const names = programs.filter((x) => p.programIds.includes(x.id)).map((x) => x.name);
  const details = [
    ['Specialist programs', names.join(' · ')],
    ['Qualifications & training', p.training.join(' · ')],
    ['Languages', p.languages.join(', ')],
  ].filter(([, value]) => value);
  const available = availabilityText(p.availability);
  return (
    <article className="profile" id={p.id}>
      <PhotoSlot src={p.photo} label={`Portrait of ${p.name}`} />
      <div className="profile__body">
        <div className="stack" style={{ gap: 6 }}>
          <h2>{p.name}</h2>
          {p.qualification && <p className="muted">{p.qualification}</p>}
        </div>
        {p.metrics.length > 0 && (
          <dl className="profile__metrics">
            {withIcons(p.metrics).map((m) => (
              <div key={m.label} className="profile__metric">
                <IconTile name={m.icon} tint={m.tint} size={34} iconSize={17} radius={10} />
                <dt>{m.label}</dt>
                <dd>{m.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {p.bio && <p style={{ lineHeight: 1.7, color: 'var(--ink)', whiteSpace: 'pre-line' }}>{p.bio}</p>}
        {details.length > 0 && (
          <dl className="profile__details">
            {details.map(([label, value]) => <div key={label}><dt className="tiny faint">{label}</dt><dd>{value}</dd></div>)}
          </dl>
        )}
        <div className="profile__foot">
          <div className="stack stack--xs">
            {p.fee != null && <p className="profile__fee">{rupees(p.fee)} <span>per session</span></p>}
            <p className="small" style={{ color: 'var(--orange-text)' }}>First session for new families: ₹{site.firstSessionPrice}</p>
            {available && <p className="small muted">Available {available.replace(/^Every day/, 'every day')}</p>}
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
