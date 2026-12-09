/** A five-question quiz in the chosen language; the assistant can start it too. */
import { useState } from 'react';
import { usePrefs } from '../../state/prefs.js';
import { useCue } from '../../state/stage.js';

interface Progress {
  readonly step: number;
  readonly score: number;
  readonly picked: number | null;
}

const START: Progress = { step: 0, score: 0, picked: null };

export function Quiz() {
  const { t } = usePrefs();
  const [started, setStarted] = useState(false);
  const [progress, setProgress] = useState<Progress>(START);
  const restart = () => {
    setProgress(START);
    setStarted(true);
  };
  useCue('quiz', restart);
  const total = t.learn.quiz.length;
  const question = t.learn.quiz[progress.step];
  return (
    <div className="quiz" aria-labelledby="quiz-title">
      <h3 id="quiz-title">{t.learn.quizTitle}</h3>
      {!started ? (
        <button type="button" className="primary" onClick={restart}>
          {t.learn.quizStart}
        </button>
      ) : question === undefined ? (
        <div role="status">
          <p className="score">{t.learn.score(progress.score, total)}</p>
          <button type="button" className="primary" onClick={restart}>
            {t.learn.again}
          </button>
        </div>
      ) : (
        <Question question={question} progress={progress} total={total} onChange={setProgress} />
      )}
    </div>
  );
}

interface QuestionProps {
  readonly question: { readonly q: string; readonly options: readonly string[]; readonly answer: number };
  readonly progress: Progress;
  readonly total: number;
  readonly onChange: (next: Progress) => void;
}

function Question({ question, progress, total, onChange }: QuestionProps) {
  const { t } = usePrefs();
  const answered = progress.picked !== null;
  const right = progress.picked === question.answer;
  return (
    <fieldset>
      <legend>
        <span className="quiz-step">{t.learn.question(progress.step + 1, total)}</span> {question.q}
      </legend>
      {question.options.map((option, index) => (
        <button
          key={option}
          type="button"
          className={`option${answered && index === question.answer ? ' correct' : ''}`}
          aria-pressed={progress.picked === index}
          disabled={answered}
          onClick={() => {
            onChange({ ...progress, picked: index, score: progress.score + (index === question.answer ? 1 : 0) });
          }}
        >
          {option}
        </button>
      ))}
      {/* The live region is always present, so screen readers announce the verdict when it appears. */}
      <p role="status" className={answered ? (right ? 'right' : 'wrong') : 'pending'}>
        {answered ? (
          <>
            {right ? t.learn.right : t.learn.wrong(question.options[question.answer] ?? '')}{' '}
            <button
              type="button"
              className="ghost"
              onClick={() => {
                onChange({ step: progress.step + 1, score: progress.score, picked: null });
              }}
            >
              {t.learn.next}
            </button>
          </>
        ) : null}
      </p>
    </fieldset>
  );
}
