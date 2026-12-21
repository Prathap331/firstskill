/** Booking progress. `current` is the index of the active step. */
export default function Steps({ labels, current }) {
  return (
    <ol className="plain steps" aria-label="Booking steps">
      {labels.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'next';
        return (
          <li key={label} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
            <span className={state === 'done' ? undefined : 'steps__num'} aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
            {label}
            {state === 'done' && <span className="sr-only">(done)</span>}
          </li>
        );
      })}
    </ol>
  );
}
export const SESSION_STEPS = ['Booking details', 'Review & checkout', 'Confirmed'];
export const PACKAGE_STEPS = ['Recommended plan', 'Review & pay', 'Confirmed'];
