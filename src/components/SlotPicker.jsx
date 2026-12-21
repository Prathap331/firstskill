import { useEffect } from 'react';
import { api } from '../api/index.js';
import { addDays, dayOfMonth, formatDate, formatDay, formatTime, monthShort, startOfWeek, timeKey, toDateKey, todayKey } from '../lib/dates.js';
import { useAsync } from '../lib/useAsync.js';
import Async from './Async.jsx';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAYS_SHOWN = 28;

export function slotRange() {
  const from = startOfWeek(todayKey());
  return { from, to: addDays(from, DAYS_SHOWN - 1) };
}
export const slotRangeText = () => {
  const { from, to } = slotRange();
  return `${formatDate(from)} – ${formatDate(to)}`;
};

/** Four-week calendar of a psychologist's open slots. Give it `key={psychologistId}`. */
export default function SlotPicker({ psychologistId, value, onChange }) {
  const { from, to } = slotRange();
  const state = useAsync(() => api.availability(psychologistId, from, to), [psychologistId, from, to]);
  const slots = state.data?.slots;

  // Start on the first open slot, and move off a slot that is no longer free.
  useEffect(() => {
    if (slots && !slots.includes(value)) onChange(slots[0] ?? null);
  }, [slots, value, onChange]);

  return (
    <Async state={state}>
      {() => {
        if (!slots.length) return <p className="notice">No open times in the next four weeks yet. Please choose another psychologist or check back soon.</p>;
        const selectedDay = value ? toDateKey(value) : toDateKey(slots[0]);
        const times = slots.filter((s) => toDateKey(s) === selectedDay);
        const openDays = new Set(slots.map(toDateKey));
        const pickDay = (day) => {
          const daySlots = slots.filter((s) => toDateKey(s) === day);
          onChange(daySlots.find((s) => value && timeKey(s) === timeKey(value)) ?? daySlots[0]);
        };
        return (
          <div className="stack" style={{ gap: 16 }}>
            <div className="calendar" aria-hidden="true">
              {WEEKDAYS.map((d) => <span className="calendar__head" key={d}>{d}</span>)}
            </div>
            <div className="calendar" role="group" aria-label="Choose a day">
              {Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(from, i)).map((day) => {
                const open = openDays.has(day);
                const n = dayOfMonth(day);
                return (
                  <button key={day} type="button" className="calendar__day" disabled={!open} aria-pressed={day === selectedDay} aria-label={`${formatDay(day)}${open ? '' : ', unavailable'}`} onClick={() => pickDay(day)}>
                    {n === 1 ? `1 ${monthShort(day)}` : n}
                  </button>
                );
              })}
            </div>
            <p className="small faint">Open slots on {formatDay(selectedDay)}</p>
            <div className="times" role="group" aria-label="Choose a time">
              {times.map((s) => <button key={s} type="button" className="time" aria-pressed={s === value} onClick={() => onChange(s)}>{formatTime(s)}</button>)}
            </div>
          </div>
        );
      }}
    </Async>
  );
}
