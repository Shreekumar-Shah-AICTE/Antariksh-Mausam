/**
 * NOAA's newest official messages, quoted word for word (in English, as issued) with their kind, source and time.
 * One tap asks the assistant to explain a message in the visitor's language.
 */
import type { Snapshot } from '../../../shared/contracts/snapshot.js';
import { usePrefs } from '../../state/prefs.js';
import { Provenance } from '../../ui/Provenance.js';

interface Props {
  readonly alerts: Snapshot['alerts'];
  readonly onAsk: (question: string) => void;
}

export function LatestAlerts({ alerts, onAsk }: Props) {
  const { t } = usePrefs();
  return (
    <section className="alerts-block" aria-labelledby="alerts-title">
      <h3 id="alerts-title">{t.alerts.title}</h3>
      <p className="muted">{t.alerts.intro}</p>
      {alerts.length === 0 ? (
        <p>{t.alerts.none}</p>
      ) : (
        <ul className="alert-list">
          {alerts.map((alert, index) => (
            <li key={`${alert.value.code}-${alert.at}`}>
              <p className="alert-title" id={`alert-${String(index)}`}>
                <span lang="en">{alert.value.title}</span> <code>{alert.value.code}</code>
              </p>
              <Provenance fact={alert} />
              <button
                type="button"
                className="ghost small"
                aria-describedby={`alert-${String(index)}`}
                onClick={() => {
                  onAsk(t.alerts.question(alert.value.title));
                }}
              >
                {t.alerts.explain}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
