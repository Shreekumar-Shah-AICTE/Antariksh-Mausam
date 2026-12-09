/** The opening answer: is space calm today? One headline, three plain facts, the live Sun, and questions to ask. */
import type { Snapshot } from '../../../shared/contracts/snapshot.js';
import { lightSeconds, minutesAndSeconds } from '../../../shared/domain/arrival.js';
import { istTime } from '../../format.js';
import { usePrefs } from '../../state/prefs.js';
import { Provenance } from '../../ui/Provenance.js';
import { StateBadge } from '../../ui/StateBadge.js';
import { SunEarth } from './SunEarth.js';

interface Props {
  readonly snapshot: Snapshot | null;
  readonly offline: boolean;
  readonly onAsk: (question: string) => void;
  readonly onShare: () => void;
}

const LIGHT = minutesAndSeconds(lightSeconds());

function Facts({ snapshot }: { readonly snapshot: Snapshot }) {
  const { t } = usePrefs();
  const wind = snapshot.wind.value;
  return (
    <ul className="facts">
      <li>{t.hero.kpLine(snapshot.kp.value.label, t.states[snapshot.waves.cloud.value.state])}</li>
      <li>{t.hero.light(LIGHT.minutes, LIGHT.seconds)}</li>
      {wind.speed > 0 ? <li>{t.hero.wind(Math.round(wind.speed), snapshot.arrivalMinutes.value)}</li> : null}
    </ul>
  );
}

function Notice({ snapshot, offline }: { readonly snapshot: Snapshot; readonly offline: boolean }) {
  const { t } = usePrefs();
  if (offline)
    return (
      <p className="notice" role="status">
        {t.hero.offline}
      </p>
    );
  return snapshot.recorded.length > 0 ? <p className="notice">{t.hero.recorded}</p> : null;
}

export function Hero({ snapshot, offline, onAsk, onShare }: Props) {
  const { t } = usePrefs();
  const state = snapshot?.headline.value.state ?? 'quiet';
  return (
    <section id="now" className={`hero hero-${state}`} aria-labelledby="now-title" aria-busy={snapshot === null}>
      <div className="hero-text">
        {snapshot === null ? <p className="skeleton" aria-hidden="true" /> : <StateBadge state={state} />}
        <h1 id="now-title" tabIndex={-1}>
          {snapshot === null ? t.tagline : t.hero.title[state]}
        </h1>
        {snapshot === null ? null : (
          <>
            <Facts snapshot={snapshot} />
            <Notice snapshot={snapshot} offline={offline} />
            <p className="updated">{t.hero.updated(istTime(snapshot.generatedAt))}</p>
            <Provenance fact={snapshot.kp} />
          </>
        )}
        <div className="starters" role="group" aria-label={t.hero.askTitle}>
          {t.hero.starters.map((question) => (
            <button
              key={question}
              type="button"
              className="chip"
              onClick={() => {
                onAsk(question);
              }}
            >
              {question}
            </button>
          ))}
        </div>
        <button type="button" className="ghost" onClick={onShare} disabled={snapshot === null}>
          {t.controls.share}
        </button>
      </div>
      <SunEarth />
    </section>
  );
}
