import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/index.js';
import Async from '../components/Async.jsx';
import Icon, { IconTile } from '../components/Icon.jsx';
import PhotoSlot from '../components/PhotoSlot.jsx';
import { site } from '../config/site.js';
import { comforts, faqs, promises, steps, trust } from '../content/home.js';
import { programs } from '../content/programs.js';
import { programVisual } from '../content/visuals.js';
import { rupees } from '../lib/money.js';
import { useAsync } from '../lib/useAsync.js';
import HomeCarousel from './HomeCarousel.jsx';

function sessionRange(packages) {
  const counts = packages.map((p) => p.childSessions + p.parentSessions);
  const [min, max] = [Math.min(...counts), Math.max(...counts)];
  return `Packages: ${min === max ? min : `${min}–${max}`} sessions`;
}

function Programs() {
  const { data: packages } = useAsync(api.packages);
  return (
    <section className="container section">
      <div className="section__head">
        <div className="stack stack--sm" style={{ maxWidth: 680 }}>
          <h2 className="section-title">A program for every concern</h2>
          <p className="lead lead--sm">Each program sets out the number of sessions for your child and for you as parents, so you know the full plan and cost before you begin.</p>
        </div>
        <Link to="/programs" className="accent-link">See all packages &amp; pricing →</Link>
      </div>
      <div className="auto-grid" style={{ '--min': '260px', '--gap': '18px' }}>
        {programs.map((p) => {
          const { icon, tint } = programVisual(p.id);
          const own = packages?.filter((x) => x.programId === p.id) ?? [];
          return (
            <Link key={p.id} to={`/programs?concern=${p.id}`} className="program-card lift">
              <IconTile name={icon} tint={tint} />
              <h3>{p.name}</h3>
              <p className="small muted" style={{ lineHeight: 1.55 }}>{p.summary}</p>
              {own.length > 0 && <span className="program-card__range">{sessionRange(own)}</span>}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Team() {
  const state = useAsync(api.psychologists);
  return (
    <section className="container section">
      <div className="section__head">
        <h2 className="section-title">Meet our psychologists</h2>
        <Link to="/psychologists" className="accent-link">Read full profiles →</Link>
      </div>
      <Async state={state}>
        {(people) => people.length === 0 ? <p className="text muted">Our psychologists’ profiles will appear here soon.</p> : (
          <div className="auto-grid" style={{ '--min': '300px', '--gap': '22px' }}>
            {people.map((p) => (
              <article key={p.id} className="person lift">
                <PhotoSlot src={p.photo} label={p.photo ? p.name : 'Psychologist photo'} />
                <div className="person__body">
                  <h3>{p.name}</h3>
                  {p.qualification && <p className="text muted">{p.qualification}</p>}
                  {p.languages.length > 0 && <p className="small">Speaks {p.languages.join(', ')}</p>}
                  <div className="row row--between" style={{ fontSize: 15 }}>
                    {p.fee != null && <span>{rupees(p.fee)} <span className="faint">/ session</span></span>}
                    <Link to={`/psychologists#${p.id}`} className="accent-link">Profile →</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Async>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="band">
      <div className="container section faq">
        <div className="faq__head">
          <p className="eyebrow">Questions parents ask</p>
          <h2 className="section-title">It’s normal to have questions</h2>
        </div>
        <div className="stack" style={{ gap: 12 }}>
          {faqs.map(([question, answer], i) => (
            <div key={question} className="faq__item">
              <h3>
                <button className="faq__button" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
                  {question}
                  <span className="faq__sign" aria-hidden="true">{open === i ? '−' : '+'}</span>
                </button>
              </h3>
              <p className="faq__answer" id={`faq-${i}`} hidden={open !== i}>{answer}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <title>first skill — Child &amp; adolescent psychology for ages 10–25</title>
      <h1 className="sr-only">first skill — child &amp; adolescent psychology for ages 10–25</h1>
      <HomeCarousel />

      <section className="container auto-grid trust" aria-label="Why parents trust us">
        {trust.map((t) => (
          <div key={t.title} className="trust__item">
            <IconTile name={t.icon} tint={t.tint} size={48} iconSize={24} />
            <span><span className="trust__title">{t.title}</span><span className="tiny muted">{t.sub}</span></span>
          </div>
        ))}
      </section>

      <section id="promise" className="band">
        <div className="container section">
          <div className="stack" style={{ gap: 12, maxWidth: 720 }}>
            <p className="eyebrow" style={{ fontWeight: 400 }}>Our promise to your family</p>
            <h2 className="section-title">Care your child can trust. Clarity you can rely on.</h2>
          </div>
          <div className="auto-grid" style={{ '--min': '300px', '--gap': '20px' }}>
            {promises.map((p) => (
              <div key={p.title} className="promise lift">
                <Icon name={p.icon} size={28} color="#0E6E8C" width={1.6} />
                <h3>{p.title}</h3>
                <p className="text muted">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Programs />

      <section className="band">
        <div className="container section">
          <h2 className="section-title">How it works</h2>
          <ol className="plain auto-grid" style={{ '--gap': '20px' }}>
            {steps.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step__num" aria-hidden="true">0{i + 1}</span>
                <h3>{s.title}</h3>
                <p className="text muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container space">
        <PhotoSlot label="Photo of a young person in an online session" className="space__photo" />
        <div className="space__copy stack">
          <p className="eyebrow">A calm, welcoming space</p>
          <h2 className="section-title">Designed so young people feel at ease from the first session</h2>
          <p className="lead lead--sm">Many children feel nervous before their first session. Sessions are online, so they can talk from a place they know, and our psychologists take time to build trust before going deeper.</p>
          <ul className="plain stack" style={{ gap: 14 }}>
            {comforts.map(([title, text]) => (
              <li key={title} className="tick-row"><span className="tick"><Icon name="check" size={13} width={3.5} /></span><span><strong>{title}</strong> — {text}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <Team />
      <Faq />

      <section className="container section">
        <div className="cta">
          <div className="stack" style={{ gap: 12 }}>
            <h2 style={{ fontSize: 'clamp(26px, 3.4vw, 34px)' }}>Start with one session for ₹{site.firstSessionPrice}</h2>
            <p className="lead lead--sm">Meet the psychologist, share your concerns and leave with a clear recommended plan — with no commitment to a package.</p>
          </div>
          <Link to="/book" className="btn btn--orange btn--lg">Book first session</Link>
        </div>
      </section>
    </>
  );
}
