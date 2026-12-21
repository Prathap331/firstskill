import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { slides } from '../content/home.js';

const INTERVAL_MS = 6000;
const DOTS = [
  [110, 110, 26, '#A880B8'], [292, 104, 22, '#60B8D8'], [316, 290, 26, '#F8B810'], [96, 300, 22, '#A0C860'],
  [200, 40, 14, '#E81820'], [360, 200, 12, '#E8A8B8'], [40, 200, 12, '#106830'], [200, 362, 14, '#083858'],
];
const CARD_DOTS = ['#EB4D22', '#60B8D8', '#A0C860'];

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

export default function HomeCarousel() {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(reduced);
  const [held, setHeld] = useState(false); // pointer or keyboard focus is inside

  useEffect(() => {
    if (paused || held) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, held]);

  const step = (n) => setIndex((i) => (i + n + slides.length) % slides.length);

  return (
    <section className="carousel" aria-roledescription="carousel" aria-label="Highlights" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="carousel__window">
        <div className="carousel__track" style={{ transform: `translateX(${-100 * index}%)` }}>
          {slides.map((s, i) => (
            <div key={s.label} className="slide" role="group" aria-roledescription="slide" aria-label={s.label} inert={i !== index}>
              <div className="slide__copy">
                <p className="eyebrow">{s.eyebrow}</p>
                <h2 className="slide__title">{s.title}</h2>
                <p className="lead slide__text">{s.text}</p>
                <div className="row">
                  <Link to={s.primary.to} className={`btn btn--lg ${s.accent ? 'btn--orange' : 'btn--navy'}`}>{s.primary.label}</Link>
                  <Link to={s.secondary.to} className="btn btn--lg btn--outline">{s.secondary.label}</Link>
                </div>
              </div>
              <div className="slide__art">
                <svg viewBox="0 0 400 400" aria-hidden="true">
                  <g transform={`rotate(${i * 45} 200 200)`}>
                    <rect x="70" y="180" width="260" height="40" rx="20" fill="#EB4D22" />
                    <rect x="180" y="70" width="40" height="260" rx="20" fill="#0B2233" />
                  </g>
                  {DOTS.map(([cx, cy, r, fill]) => <circle key={fill} cx={cx} cy={cy} r={r} fill={fill} />)}
                </svg>
                {s.cards.map(([title, sub], c) => (
                  <div key={title} className={`float float--${c + 1}`}>
                    <div className="float__card">
                      <span className="float__dot" style={{ background: CARD_DOTS[c] }} />
                      <span><span className="float__title">{title}</span><span className="float__sub">{sub}</span></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="carousel__controls">
        <div className="auto-grid carousel__tabs" role="tablist" aria-label="Choose a highlight">
          {slides.map((s, i) => (
            <button key={s.label} role="tab" aria-selected={i === index} className="carousel__tab lift" onClick={() => setIndex(i)} onMouseEnter={() => setIndex(i)}>
              <span className="carousel__num">0{i + 1}</span>
              <span className="carousel__tab-title">{s.label}</span>
              <span className="tiny faint">{s.sub}</span>
            </button>
          ))}
        </div>
        <div className="carousel__buttons">
          <button className="icon-btn" aria-label="Previous slide" onClick={() => step(-1)}><Icon name="left" size={18} width={2} /></button>
          <button className="icon-btn" aria-label={paused ? 'Play slideshow' : 'Pause slideshow'} onClick={() => setPaused(!paused)}><Icon name={paused ? 'play' : 'pause'} size={18} width={2} /></button>
          <button className="icon-btn icon-btn--navy" aria-label="Next slide" onClick={() => step(1)}><Icon name="right" size={18} width={2} /></button>
        </div>
      </div>
    </section>
  );
}
