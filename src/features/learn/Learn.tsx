/** Learn: how to read the scales, the words to know, and a five-question quiz. */
import { G_THRESHOLDS } from '../../../shared/config/scales.js';
import { usePrefs } from '../../state/prefs.js';
import { Section } from '../../ui/Section.js';
import { Quiz } from './Quiz.js';

export function Learn() {
  const { t } = usePrefs();
  return (
    <Section id="learn" title={t.learn.title}>
      <div className="learn-grid">
        <div>
          <h3>{t.learn.scalesTitle}</h3>
          <p>{t.learn.scalesIntro}</p>
          <ol className="g-ladder">
            {G_THRESHOLDS.map((kp, index) => (
              <li key={kp} className={`g-${String(index + 1)}`}>
                {t.learn.gRow(index + 1, kp)}
              </li>
            ))}
          </ol>
          <h3>{t.learn.glossaryTitle}</h3>
          <dl className="glossary">
            {t.learn.glossary.map(([term, meaning]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Quiz />
      </div>
    </Section>
  );
}
