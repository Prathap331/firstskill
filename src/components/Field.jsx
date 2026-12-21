import { useId } from 'react';

export default function Field({ label, error, as: Tag = 'input', children, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props}>
        {children}
      </Tag>
      {error && <span className="field__error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}
