/** The stage: what the assistant can drive (replay, sections, language, level, radio and quiz cues). */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Action } from '../../shared/contracts/assistant.js';
import { renderInApp } from '../test/render.js';
import { usePrefs } from './prefs.js';
import { CUE_EVENTS, useCue, useStage } from './stage.js';

function Probe({ actions }: { readonly actions: readonly Action[] }) {
  const { run, storm, cues, setStorm } = useStage();
  const { lang, level } = usePrefs();
  return (
    <>
      {actions.map((action) => (
        <button
          key={JSON.stringify(action)}
          type="button"
          onClick={() => {
            run(action);
          }}
        >
          {action.type}
        </button>
      ))}
      <button
        type="button"
        onClick={() => {
          setStorm('may-2024');
        }}
      >
        pick
      </button>
      <output>{`${storm}|${String(cues.replay)}|${lang}|${level}`}</output>
    </>
  );
}

function Listener({ onRadio }: { readonly onRadio: () => void }) {
  useCue('radio', onRadio);
  return null;
}

const press = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
};

describe('stage', () => {
  it('opens a replay with a cue, and a hand-picked storm clears the cue', () => {
    renderInApp(<Probe actions={[{ type: 'open-replay', storm: 'jan-2026' }]} />);
    press('open-replay');
    press('open-replay');
    expect(screen.getByRole('status')).toHaveTextContent(/^jan-2026\|2\|/);
    press('pick');
    expect(screen.getByRole('status')).toHaveTextContent(/^may-2024\|0\|/);
  });

  it('switches language and explanation level, and shows sections', () => {
    renderInApp(
      <Probe
        actions={[
          { type: 'set-language', lang: 'gu' },
          { type: 'set-level', level: 'scientist' },
          { type: 'show-section', section: 'india' },
        ]}
      />,
    );
    press('set-language');
    press('set-level');
    press('show-section');
    expect(screen.getByRole('status')).toHaveTextContent(/\|gu\|scientist$/);
  });

  it('fires the radio and quiz cues for the features that listen', () => {
    const onRadio = vi.fn();
    const onQuiz = vi.fn();
    window.addEventListener(CUE_EVENTS.quiz, onQuiz);
    const { unmount } = renderInApp(
      <>
        <Listener onRadio={onRadio} />
        <Probe actions={[{ type: 'play-radio' }, { type: 'start-quiz' }]} />
      </>,
    );
    press('play-radio');
    press('start-quiz');
    expect(onRadio).toHaveBeenCalledOnce();
    expect(onQuiz).toHaveBeenCalledOnce();
    unmount();
    window.dispatchEvent(new Event(CUE_EVENTS.radio));
    expect(onRadio).toHaveBeenCalledOnce();
    window.removeEventListener(CUE_EVENTS.quiz, onQuiz);
  });

  it('refuses to run outside its provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe actions={[]} />)).toThrow('useStage needs a StageProvider');
  });
});
