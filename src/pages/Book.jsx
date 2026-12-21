import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/index.js';
import Async from '../components/Async.jsx';
import Field from '../components/Field.jsx';
import PillGroup from '../components/PillGroup.jsx';
import SlotPicker, { slotRangeText } from '../components/SlotPicker.jsx';
import Steps, { SESSION_STEPS } from '../components/Steps.jsx';
import { site } from '../config/site.js';
import { AGES, DURATIONS, MODES, SELF_HARM_SIGN, SIGNS } from '../content/labels.js';
import { personTint } from '../content/visuals.js';
import { formatDay, formatTime } from '../lib/dates.js';
import { rupees } from '../lib/money.js';
import { bookingDraft } from '../lib/storage.js';
import { useAsync } from '../lib/useAsync.js';

const EMPTY = {
  programId: null, psychologistId: null, startsAt: null, mode: 'in_person',
  child: { id: null, firstName: '', age: 13 },
  signs: [], duration: DURATIONS[1], description: '', seenBefore: false,
};

/** Someone without packages yet hasn't been tied to any program, so they show for all. */
const offers = (psychologist, programId) => !psychologist.programIds.length || psychologist.programIds.includes(programId);

/** Link parameters win over a saved draft, which wins over the defaults. */
function initialDraft({ programs, psychologists, child, params }) {
  const saved = bookingDraft.get() ?? EMPTY;
  const known = (list, ...ids) => ids.find((id) => list.some((x) => x.id === id));
  const draft = { ...EMPTY, ...saved };
  if (child) {
    Object.assign(draft, {
      child: { id: child.id, firstName: child.firstName, age: child.age ?? EMPTY.child.age },
      signs: child.signs, duration: child.duration || EMPTY.duration, description: child.description, seenBefore: true,
    });
  } else if (saved.child.id) {
    draft.child = EMPTY.child; // the draft was for a child on the account, but this visit isn't
  }
  // The link holds an id, or a name when it comes from the packages table, which has no id.
  const linked = psychologists.find((p) => [p.id, p.name].includes(params.get('psychologist')));
  draft.psychologistId = known(psychologists, linked?.id, child?.psychologist.id, draft.psychologistId) ?? null;
  draft.programId = known(programs, params.get('concern'), child?.program.id, draft.programId) ?? programs[0].id;
  // A link to a psychologist alone opens on a concern they work with.
  if (linked && !params.get('concern') && !offers(linked, draft.programId)) [draft.programId] = linked.programIds;
  return draft;
}

function PriceBox({ psychologistId, childId }) {
  const state = useAsync(() => api.quote({ type: 'session', psychologistId, childId }), [psychologistId, childId]);
  return (
    <Async state={state}>
      {({ lines, total, newFamilyOffer }) => (
        <div className="price-box">
          <span className="stack" style={{ gap: 2 }}>
            <span className="strong" style={{ fontSize: 15 }}>{newFamilyOffer ? 'First session' : 'Session'}</span>
            {newFamilyOffer && <span className="tiny" style={{ color: 'var(--brown)' }}>New family offer</span>}
          </span>
          <span style={{ textAlign: 'right' }}>
            <span className="price-box__amount">{rupees(total)}</span>
            {lines.length > 1 && <s className="tiny strike">{rupees(lines[0].amount)}</s>}
          </span>
        </div>
      )}
    </Async>
  );
}

function BookForm({ programs, psychologists, child, params }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(() => initialDraft({ programs, psychologists, child, params }));
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setChild = (patch) => setDraft((d) => ({ ...d, child: { ...d.child, ...patch } }));
  const setStartsAt = useCallback((startsAt) => setDraft((d) => ({ ...d, startsAt })), []);

  const available = psychologists.filter((p) => offers(p, draft.programId));
  const psychologist = available.find((p) => p.id === draft.psychologistId) ?? available[0];
  const program = programs.find((p) => p.id === draft.programId);
  const toggleSign = (sign) => set({ signs: draft.signs.includes(sign) ? draft.signs.filter((s) => s !== sign) : [...draft.signs, sign] });
  const pickPsychologist = (p) => set({ psychologistId: p.id, startsAt: null });
  const startsAt = psychologist ? draft.startsAt : null;

  const submit = (e) => {
    e.preventDefault();
    bookingDraft.set({ ...draft, psychologistId: psychologist.id });
    navigate('/checkout');
  };

  return (
    <form className="split" onSubmit={submit}>
      <div className="split__main stack">
        <section className="card">
          <h2 className="card-title">1 · What would you like help with?</h2>
          <PillGroup large legend="Concern" value={draft.programId} onChange={(programId) => set({ programId })} options={programs.map((p) => ({ value: p.id, label: p.name }))} />
        </section>

        <section className="card card--peach">
          <div className="stack" style={{ gap: 6 }}>
            <h2 className="card-title">2 · Tell us about your child</h2>
            <p className="text muted">Share as much or as little as you’re comfortable with. It helps the psychologist prepare for the first session.</p>
          </div>
          <div className="child-row">
            <Field label="Child’s first name" placeholder="e.g. Aarav" autoComplete="off" maxLength={60} value={draft.child.firstName} disabled={Boolean(draft.child.id)} onChange={(e) => setChild({ firstName: e.target.value })} />
            <Field label="Age" as="select" value={draft.child.age} onChange={(e) => setChild({ age: Number(e.target.value) })}>
              {AGES.map((a) => <option key={a} value={a}>{a} years</option>)}
            </Field>
          </div>
          <fieldset className="group">
            <legend>What have you noticed? <span className="faint" style={{ fontWeight: 400 }}>Choose all that apply</span></legend>
            <div className="pills">
              {SIGNS.map((s) => <button key={s} type="button" className="pill pill--warm" aria-pressed={draft.signs.includes(s)} onClick={() => toggleSign(s)}>{s}</button>)}
            </div>
          </fieldset>
          <div role="status">
            {draft.signs.includes(SELF_HARM_SIGN) && (
              <p className="notice notice--safety">Thank you for telling us. We’ll prioritise your booking. If your child is in immediate danger, please call <a href="tel:112"><strong>112</strong></a>, or Tele-MANAS on <a href="tel:14416"><strong>14416</strong></a> (24×7) right now.</p>
            )}
          </div>
          <fieldset className="group">
            <legend>How long has this been going on?</legend>
            <PillGroup legend="Duration" value={draft.duration} onChange={(duration) => set({ duration })} options={DURATIONS.map((d) => ({ value: d, label: d }))} />
          </fieldset>
          <Field label="Your concerns in your own words" as="textarea" rows={5} maxLength={4000} value={draft.description} onChange={(e) => set({ description: e.target.value })} placeholder="For example: what’s been happening, when it started, how it’s affecting school, friends or home, and anything you’ve already tried." />
          <div className="row" style={{ gap: 24, alignItems: 'flex-start' }}>
            <fieldset className="group">
              <legend>Seen a psychologist before?</legend>
              <PillGroup legend="Seen a psychologist before" value={draft.seenBefore} onChange={(seenBefore) => set({ seenBefore })} options={[{ value: true, label: 'Yes' }, { value: false, label: 'No' }]} />
            </fieldset>
            <fieldset className="group">
              <legend>Session mode</legend>
              <PillGroup legend="Session mode" value={draft.mode} onChange={(mode) => set({ mode })} options={Object.entries(MODES).map(([value, label]) => ({ value, label }))} />
            </fieldset>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">3 · Choose a psychologist</h2>
          {!psychologist && <p className="notice">No psychologist is listed for {program.name} yet. Please choose another concern above, or check back soon.</p>}
          <div className="auto-grid" role="group" aria-label="Psychologist" style={{ '--min': '200px', '--gap': '12px' }}>
            {available.map((p) => (
              <button key={p.id} type="button" className="choice" aria-pressed={p === psychologist} onClick={() => pickPsychologist(p)}>
                <span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
                  <span className="avatar" style={{ '--tint': personTint(psychologists.indexOf(p)) }} aria-hidden="true">{p.initials}</span>
                  <span className="stack" style={{ gap: 0 }}><span className="strong">{p.name}</span>{p.qualification && <span className="tiny muted">{p.qualification}</span>}</span>
                </span>
                {p.languages.length > 0 && <span className="tiny muted">{p.languages.join(', ')}</span>}
                {p.fee != null && <span style={{ fontSize: 15 }}>{rupees(p.fee)} <span className="tiny faint">/ session</span></span>}
              </button>
            ))}
          </div>
        </section>

        {psychologist && <section className="card">
          <div className="row row--between">
            <h2 className="card-title">4 · Pick a time with {psychologist.name}</h2>
            <span className="small muted">{slotRangeText()}</span>
          </div>
          <SlotPicker key={psychologist.id} psychologistId={psychologist.id} value={draft.startsAt} onChange={setStartsAt} />
        </section>}
      </div>

      <aside className="card card--summary split__side">
        <h2 className="card-title">Your booking</h2>
        <dl className="booking-summary">
          <dt>For</dt><dd>{draft.child.firstName || 'Your child'}, {draft.child.age}</dd>
          <dt>Concern</dt><dd>{program.name}</dd>
          <dt>Psychologist</dt><dd>{psychologist?.name ?? 'Not available yet'}</dd>
          <dt>When</dt><dd>{startsAt ? `${formatDay(startsAt)} · ${formatTime(startsAt)}` : 'Choose a time'}</dd>
          <dt>Mode</dt><dd>{MODES[draft.mode]}</dd>
        </dl>
        {psychologist && <PriceBox key={psychologist.id} psychologistId={psychologist.id} childId={draft.child.id} />}
        <button className="btn btn--navy btn--lg" disabled={!startsAt}>Continue to checkout →</button>
        <ul className="plain assurances">
          <li>You’ll review everything before paying</li>
          <li>Free rescheduling up to {site.rescheduleNoticeHours} hours before</li>
          <li>Packages are recommended after the first session</li>
        </ul>
      </aside>
    </form>
  );
}

export default function Book() {
  const [params] = useSearchParams();
  const childId = params.get('child');
  const state = useAsync(() => Promise.all([api.programs(), api.psychologists(), childId ? api.child(childId) : null]), [childId]);
  return (
    <div className="container flow">
      <title>Book a session — first skill</title>
      <Steps labels={SESSION_STEPS} current={0} />
      <div className="stack stack--sm">
        <h1 className="page-title page-title--step">Let’s find the right support for your child</h1>
        <p className="lead lead--sm" style={{ maxWidth: 720 }}>It takes about 3 minutes. Everything you share is confidential and only seen by your child’s psychologist.</p>
      </div>
      <Async state={state}>
        {([programs, psychologists, child]) => <BookForm key={childId ?? 'new'} programs={programs} psychologists={psychologists} child={child} params={params} />}
      </Async>
    </div>
  );
}
