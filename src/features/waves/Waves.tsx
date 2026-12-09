/** The three waves, each with its NOAA scale, its live reading and an explanation at the chosen level. */
import { WAVES, type WaveId } from '../../../shared/config/states.js';
import type { Snapshot } from '../../../shared/contracts/snapshot.js';
import { levelWord } from '../../../shared/domain/scale.js';
import { usePrefs } from '../../state/prefs.js';
import { Provenance } from '../../ui/Provenance.js';
import { Section } from '../../ui/Section.js';
import { StateBadge } from '../../ui/StateBadge.js';

const LETTER: Readonly<Record<WaveId, 'R' | 'S' | 'G'>> = { light: 'R', particles: 'S', cloud: 'G' };

/** The live reading behind each wave, with its own provenance. */
function reading(snapshot: Snapshot, wave: WaveId) {
  if (wave === 'light') return { text: snapshot.flare.value.current, fact: snapshot.flare };
  if (wave === 'particles') return { text: `${snapshot.protons.value.pfu.toFixed(2)} pfu`, fact: snapshot.protons };
  return { text: snapshot.kp.value.label, fact: snapshot.kp };
}

export function WaveCard({ snapshot, wave }: { readonly snapshot: Snapshot; readonly wave: WaveId }) {
  const { t, level } = usePrefs();
  const info = snapshot.waves[wave].value;
  const scale = snapshot.scales[LETTER[wave]].value;
  const now = reading(snapshot, wave);
  return (
    <article className={`wave wave-${wave}`} aria-labelledby={`wave-${wave}`}>
      <header>
        <h3 id={`wave-${wave}`}>{t.waves.names[wave]}</h3>
        <StateBadge state={info.state} />
      </header>
      <p className="scale-name">{t.waves.scales[wave]}</p>
      <p className="travel">{t.waves.travel[wave]}</p>
      <dl className="reading">
        <div>
          <dt>{t.waves.reading[wave]}</dt>
          <dd>{now.text}</dd>
        </div>
        <div>
          <dt>NOAA</dt>
          <dd>{t.waves.level(LETTER[wave], scale, t.levelWords[levelWord(scale)])}</dd>
        </div>
      </dl>
      <p className="about">{t.waves.about[wave][level]}</p>
      <Provenance fact={now.fact} />
    </article>
  );
}

export function Waves({ snapshot }: { readonly snapshot: Snapshot }) {
  const { t } = usePrefs();
  return (
    <Section id="waves" title={t.waves.title} intro={t.waves.intro}>
      <div className="wave-grid">
        {WAVES.map((wave) => (
          <WaveCard key={wave} snapshot={snapshot} wave={wave} />
        ))}
      </div>
    </Section>
  );
}
