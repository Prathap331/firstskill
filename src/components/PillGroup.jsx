/** A row of buttons where one option is selected. `options`: [{ value, label, disabled? }]. */
export default function PillGroup({ legend, options, value, onChange, large = false }) {
  return (
    <div role="group" aria-label={legend} className={`pills ${large ? 'pills--lg' : ''}`}>
      {options.map((o) => (
        <button key={o.value} type="button" className={`pill ${large ? 'pill--lg' : ''}`} aria-pressed={o.value === value} disabled={o.disabled} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
