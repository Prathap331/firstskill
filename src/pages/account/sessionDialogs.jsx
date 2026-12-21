import { useCallback, useState } from 'react';
import { api } from '../../api/index.js';
import Dialog from '../../components/Dialog.jsx';
import SlotPicker, { slotRangeText } from '../../components/SlotPicker.jsx';
import { formatDay, formatTime } from '../../lib/dates.js';

function SlotDialog({ title, intro, psychologistId, confirmLabel, onConfirm, onClose }) {
  const [slot, setSlot] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pick = useCallback((s) => setSlot(s), []);
  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm(slot);
    } catch (e) {
      setError(e.message);
      setAttempt((n) => n + 1); // refresh the calendar in case the slot was taken
      setBusy(false);
    }
  };
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="text muted">{intro}</p>
      <p className="small faint">{slotRangeText()}</p>
      <SlotPicker key={attempt} psychologistId={psychologistId} value={slot} onChange={pick} />
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      <button className="btn btn--navy btn--lg" disabled={!slot || busy} onClick={confirm}>{slot ? confirmLabel(slot) : 'Choose a time'}</button>
    </Dialog>
  );
}

export function RescheduleDialog({ session: s, onDone, onClose }) {
  return (
    <SlotDialog
      title={`Reschedule ${s.label.toLowerCase()}`}
      intro={`Currently ${formatDay(s.startsAt)}, ${formatTime(s.startsAt)} with ${s.psychologist.name}. Choose a new time.`}
      psychologistId={s.psychologist.id}
      confirmLabel={(slot) => `Move to ${formatDay(slot)}, ${formatTime(slot)}`}
      onConfirm={async (slot) => {
        await api.rescheduleSession(s.id, slot);
        onDone();
      }}
      onClose={onClose}
    />
  );
}

export function WeeklySlotDialog({ pkg, childName, onDone, onClose }) {
  const n = pkg.childSessionsUnscheduled;
  return (
    <SlotDialog
      title="Choose a weekly slot"
      intro={`${childName} has ${n} child session${n === 1 ? '' : 's'} left to schedule. Pick the first one and we’ll book the same time every week with ${pkg.psychologist.name}.`}
      psychologistId={pkg.psychologist.id}
      confirmLabel={(slot) => `Book weekly from ${formatDay(slot)}, ${formatTime(slot)}`}
      onConfirm={async (slot) => {
        await api.scheduleWeekly(pkg.id, slot);
        onDone();
      }}
      onClose={onClose}
    />
  );
}

export function RescheduleButton({ session, onDone, className = 'btn btn--line' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} disabled={!session.canReschedule} title={session.canReschedule ? undefined : 'Sessions can be moved online up to 24 hours before'} onClick={() => setOpen(true)}>Reschedule</button>
      {open && <RescheduleDialog session={session} onClose={() => setOpen(false)} onDone={() => { setOpen(false); onDone(); }} />}
    </>
  );
}
