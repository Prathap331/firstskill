import { useEffect, useId, useRef } from 'react';
import Icon from './Icon.jsx';

/** Modal dialog. Mount it to open; `onClose` runs on Escape, backdrop click or the close button. */
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="stack">
        <div className="row row--between" style={{ flexWrap: 'nowrap' }}>
          <h2 className="card-title" id={titleId}>{title}</h2>
          <button type="button" className="icon-btn icon-btn--sm" aria-label="Close" onClick={onClose}><Icon name="close" size={16} width={2} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
