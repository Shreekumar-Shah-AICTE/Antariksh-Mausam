/** The India lens: yesterday at the Hyderabad magnetic observatory, and India's place in space weather history. */
import type { IndiaReport } from '../../../shared/contracts/snapshot.js';
import { usePrefs } from '../../state/prefs.js';
import { DeltaChart } from '../../ui/DeltaChart.js';
import { Provenance } from '../../ui/Provenance.js';
import { Section } from '../../ui/Section.js';
import { StateBadge } from '../../ui/StateBadge.js';

function Stories() {
  const { t } = usePrefs();
  return (
    <div className="stories">
      <h3>{t.india.storiesTitle}</h3>
      <ol>
        {t.india.stories.map((story) => (
          <li key={story.year}>
            <span className="year">{story.year}</span> {story.text}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function IndiaLens({ india }: { readonly india: IndiaReport | null }) {
  const { t } = usePrefs();
  return (
    <Section id="india" title={t.india.title} intro={t.india.intro}>
      {india === null ? (
        <p className="skeleton tall" aria-hidden="true" />
      ) : (
        <div className="india-grid">
          <div className="india-chart">
            <p className="swing">
              <strong>{t.india.swing(Math.round(india.range.value))}</strong> <StateBadge state={india.state.value} />
            </p>
            <p>{t.india.meaning[india.state.value]}</p>
            {india.recorded ? <p className="notice">{t.india.recorded}</p> : null}
            <DeltaChart
              points={india.series.value}
              label={t.india.chartLabel(india.day, Math.round(india.range.value))}
              axis={t.india.axis}
            />
            <Provenance fact={india.series} />
          </div>
          <Stories />
        </div>
      )}
    </Section>
  );
}
