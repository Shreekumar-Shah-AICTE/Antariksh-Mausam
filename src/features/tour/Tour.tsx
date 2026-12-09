/** The first-visit tour: four short steps in a modal dialog (native <dialog>: focus trap and Esc for free). */
import { useEffect, useRef, useState } from 'react';
import { usePrefs } from '../../state/prefs.js';

export function Tour({ onClose }: { readonly onClose: () => void }) {
  const { t } = usePrefs();
  const [step, setStep] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element !== null && typeof element.showModal === 'function' && !element.open) element.showModal();
  }, []);
  const steps = t.tour.steps;
  const current = steps[step] ?? steps[0];
  const last = step === steps.length - 1;
  return (
    <dialog
      ref={dialog}
      className="tour"
      aria-labelledby="tour-title"
      onClose={onClose}
      open={typeof HTMLDialogElement === 'undefined' || undefined}
    >
      <p className="tour-step">
        {String(step + 1)} / {String(steps.length)} · {t.tour.label}
      </p>
      <h2 id="tour-title">{current?.title}</h2>
      <p>{current?.text}</p>
      <div className="tour-buttons">
        <button type="button" className="ghost" onClick={onClose}>
          {t.tour.skip}
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => {
            if (last) onClose();
            else setStep(step + 1);
          }}
        >
          {last ? t.tour.done : t.tour.next}
        </button>
      </div>
    </dialog>
  );
}
