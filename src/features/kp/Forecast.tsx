/** NOAA's official three-day outlook, labelled as an official forecast, never mixed with observations. */
import type { Snapshot } from '../../../shared/contracts/snapshot.js';
import { dayLabel, percent } from '../../format.js';
import { usePrefs } from '../../state/prefs.js';
import { Provenance } from '../../ui/Provenance.js';

export function Forecast({ forecast }: { readonly forecast: Snapshot['forecast'] }) {
  const { t } = usePrefs();
  return (
    <div className="forecast">
      <h3>{t.kp.forecastTitle}</h3>
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">{t.kp.day}</th>
            <th scope="col">{t.kp.g}</th>
            <th scope="col">{t.kp.rMinor}</th>
            <th scope="col">{t.kp.rMajor}</th>
            <th scope="col">{t.kp.s}</th>
          </tr>
        </thead>
        <tbody>
          {forecast.value.map((day) => (
            <tr key={day.date}>
              <th scope="row">{dayLabel(day.date)}</th>
              <td>{day.g === 0 ? '–' : `G${String(day.g)}`}</td>
              <td>{percent(day.rMinor)}</td>
              <td>{percent(day.rMajor)}</td>
              <td>{percent(day.s)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Provenance fact={forecast} />
    </div>
  );
}
