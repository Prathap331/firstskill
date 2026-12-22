import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/index.js';
import Async from '../components/Async.jsx';
import Icon, { IconTile } from '../components/Icon.jsx';
import PillGroup from '../components/PillGroup.jsx';
import { site } from '../config/site.js';
import { programs } from '../content/programs.js';
import { programVisual } from '../content/visuals.js';
import { packagePrice, rupees } from '../lib/money.js';
import { useAsync } from '../lib/useAsync.js';

const EXPLAIN = [
  ['Simple pricing', 'Price = sessions × your psychologist’s fee. Packages then get a discount of 5–15%, and you see the final total before paying.'],
  ['Parent counselling included', 'Parent sessions help you understand what your child is going through and how to respond at home.'],
  ['Plans adapt to progress', 'Your psychologist reviews progress with you and recommends adding or reducing sessions when needed.'],
];

function Tier({ tier, bookUrl }) {
  const { fee } = tier;
  const { sessions, price, discount, total } = packagePrice(tier, fee);
  return (
    <div className={`tier ${tier.recommended ? 'tier--best' : ''}`}>
      <div className="row row--between" style={{ gap: 8 }}>
        <h4 className="tier__name">{tier.name}</h4>
        {tier.recommended && <span className="tag tag--navy tag--mini">Recommended</span>}
      </div>
      <div className="stack stack--xs small" style={{ color: 'var(--ink-2)' }}>
        {tier.description ? <span>{tier.description}</span> : (
          <>
            <span>{tier.childSessions} sessions for your child</span>
            <span>{tier.parentSessions ? `${tier.parentSessions} parent counselling sessions` : 'No parent sessions'}</span>
          </>
        )}
      </div>
      <div className="tier__lines">
        <div className="line-item"><span className="muted">Price <span style={{ fontSize: 12 }}>({sessions} × {rupees(fee)})</span></span>{discount > 0 ? <s className="strike nowrap">{rupees(price)}</s> : <span className="nowrap">{rupees(price)}</span>}</div>
        {discount > 0 && <div className="line-item"><span className="muted">Discount ({tier.discountPct}%)</span><span className="save nowrap">− {rupees(discount)}</span></div>}
      </div>
      <div className="line-item" style={{ alignItems: 'baseline' }}><span className="small strong">Total</span><span className="tier__total">{rupees(total)}</span></div>
      {discount > 0 && <span className="tag tag--green tag--mini">You save {rupees(discount)}</span>}
      <Link to={bookUrl} className={`btn ${tier.recommended ? 'btn--navy' : 'btn--line'}`}>Start with ₹{site.firstSessionPrice} session</Link>
    </div>
  );
}

/** One button per counsellor offering this program, then their packages for it. */
function Packages({ program, packages }) {
  const doctors = [...new Set(packages.map((p) => p.counsellorId))];
  const nameOf = (id) => packages.find((p) => p.counsellorId === id).doctorName;
  const [chosen, setChosen] = useState(null);
  const doctor = doctors.includes(chosen) ? chosen : doctors[0]; // keeps the choice between programs when it can
  if (!packages.length) return <p className="text muted">Packages for this program will appear here soon.</p>;
  const feeText = (id) => {
    const fees = packages.filter((p) => p.counsellorId === id).map((p) => p.fee);
    return `${Math.min(...fees) === Math.max(...fees) ? '' : 'from '}${rupees(Math.min(...fees))}`;
  };
  const bookUrl = `/book?${new URLSearchParams({ concern: program.id, psychologist: doctor })}`;
  return (
    <>
      <div className="programs__fee">
        <h3>Fee depends on your psychologist</h3>
        <PillGroup large legend="Psychologist" value={doctor} onChange={setChosen} options={doctors.map((id) => ({ value: id, label: `${nameOf(id)} · ${feeText(id)}/session` }))} />
      </div>
      <div className="auto-grid" style={{ '--min': '220px' }}>
        {packages.filter((p) => p.counsellorId === doctor).map((p) => <Tier key={p.id} tier={p} bookUrl={bookUrl} />)}
      </div>
      <div className="offer">
        <p>Packages are bought after the first session, once your psychologist recommends the right plan. Start with a first session for <strong>₹{site.firstSessionPrice}</strong> (usually {feeText(doctor)}).</p>
        <Link to={bookUrl} className="btn btn--orange">Book for ₹{site.firstSessionPrice}</Link>
      </div>
    </>
  );
}

function ProgramDetail({ program, packages }) {
  const { icon, tint, accent } = programVisual(program.id);
  return (
    <article className="card programs__detail">
      <div className="stack" style={{ gap: 14 }}>
        <div className="row" style={{ gap: 16, flexWrap: 'nowrap' }}>
          <IconTile name={icon} tint={tint} color={accent} size={64} iconSize={32} radius={20} />
          <h2>{program.name}</h2>
        </div>
        <p style={{ color: 'var(--ink-2)', lineHeight: 1.65 }}>{program.description}</p>
      </div>
      <div className="programs__columns">
        <div>
          <h3 className="label-caps"><Icon name="eye" size={18} color="#C2380F" /> Signs you may notice</h3>
          <ul>{program.signs.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div>
          <h3 className="label-caps"><Icon name="heart" size={18} color="#106830" /> How we help</h3>
          <p className="text">{program.help}</p>
        </div>
      </div>
      <Async state={packages}>{(list) => <Packages program={program} packages={list.filter((p) => p.programId === program.id)} />}</Async>
    </article>
  );
}

export default function Programs() {
  const [params, setParams] = useSearchParams();
  const state = useAsync(api.packages);
  const selected = programs.find((p) => p.id === params.get('concern')) ?? programs[0];
  return (
    <>
      <title>Programs &amp; packages — first skill</title>
      <section className="container intro">
        <p className="eyebrow eyebrow--teal">Programs &amp; packages · Ages 10–25</p>
        <h1 className="page-title">A clear plan for your child, with the full cost upfront.</h1>
        <p className="lead">Choose a concern to see its packages. Each package shows the full price (sessions × your psychologist’s fee), your package discount, and the total you pay.</p>
      </section>
      <section className="container programs">
        <div className="split">
          <nav className="programs__nav" aria-label="Concerns">
            {programs.map((p) => {
              const { icon, tint } = programVisual(p.id);
              return (
                <button key={p.id} className="programs__option" aria-pressed={p.id === selected.id} onClick={() => setParams({ concern: p.id }, { replace: true, preventScrollReset: true })}>
                  <IconTile name={icon} tint={tint} size={36} iconSize={20} radius={10} />
                  {p.name}
                </button>
              );
            })}
          </nav>
          <ProgramDetail program={selected} packages={state} />
        </div>
      </section>
      <section className="band">
        <div className="container auto-grid explain">
          {EXPLAIN.map(([title, text]) => <div key={title}><h3>{title}</h3><p className="text muted">{text}</p></div>)}
        </div>
      </section>
    </>
  );
}
