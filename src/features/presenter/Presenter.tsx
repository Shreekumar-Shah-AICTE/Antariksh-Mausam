/**
 * Presenter mode for a live demo: six steps, one section each, larger type, ← / → to move, Esc to leave.
 * The step moves the page (an effect on the DOM), never the data.
 */
import { useEffect, useState } from 'react';
import type { SectionId } from '../../../shared/contracts/assistant.js';
import { usePrefs } from '../../state/prefs.js';
import { showSection } from '../../state/scroll.js';

export const STEPS: readonly (SectionId | 'assistant')[] = ['now', 'waves', 'india', 'replay', 'radio', 'assistant'];

function focusStep(step: SectionId | 'assistant'): void {
  if (step !== 'assistant') {
    showSection(step);
    return;
  }
  document.getElementById('assistant')?.scrollIntoView({ block: 'start' });
  document.getElementById('question')?.focus();
}

/** Marks the page as presenting while mounted and spotlights the current section. */
function useSpotlight(current: SectionId | 'assistant'): void {
  useEffect(() => {
    document.body.classList.add('presenting');
    return () => {
      document.body.classList.remove('presenting');
      document.querySelector('.spotlight')?.classList.remove('spotlight');
    };
  }, []);
  useEffect(() => {
    focusStep(current);
    document.querySelector('.spotlight')?.classList.remove('spotlight');
    document.getElementById(current)?.classList.add('spotlight');
  }, [current]);
}

/** ← / → (and Page Up / Down from a clicker) move between steps; Esc leaves. */
function useStepKeys(last: number, setStep: (move: (now: number) => number) => void, onExit: () => void): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onExit();
      if (event.key === 'ArrowRight' || event.key === 'PageDown') setStep((now) => Math.min(now + 1, last));
      if (event.key === 'ArrowLeft' || event.key === 'PageUp') setStep((now) => Math.max(now - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [last, onExit, setStep]);
}

export function Presenter({ onExit }: { readonly onExit: () => void }) {
  const { t } = usePrefs();
  const [step, setStep] = useState(0);
  const last = STEPS.length - 1;
  useSpotlight(STEPS[step] ?? 'now');
  useStepKeys(last, setStep, onExit);
  return (
    <div className="presenter-bar" role="region" aria-label={t.controls.presenter}>
      <p>
        <span className="step">{t.presenter.step(step + 1, STEPS.length)}</span> <strong>{t.presenter.titles[step]}</strong>
      </p>
      <p className="keys">{t.presenter.keys}</p>
      <div className="presenter-buttons">
        <button
          type="button"
          className="ghost"
          disabled={step === 0}
          onClick={() => {
            setStep(step - 1);
          }}
        >
          ← {t.presenter.prev}
        </button>
        <button
          type="button"
          className="primary"
          disabled={step === last}
          onClick={() => {
            setStep(step + 1);
          }}
        >
          {t.presenter.next} →
        </button>
        <button type="button" className="ghost" onClick={onExit}>
          {t.presenter.exit}
        </button>
      </div>
    </div>
  );
}
