/** Storm replay: a recorded storm played back hour by hour, with its key moments told in words. */
import { STORMS, STORM_IDS } from '../../../shared/data/recorded.js';
import { usePrefs } from '../../state/prefs.js';
import { useStage } from '../../state/stage.js';
import { Choice } from '../../ui/Choice.js';
import { Section } from '../../ui/Section.js';
import { ReplayPlayer } from './ReplayPlayer.js';

export function StormReplay() {
  const { t } = usePrefs();
  const { storm, cues, setStorm } = useStage();
  return (
    <Section id="replay" title={t.replay.title} intro={t.replay.intro}>
      <Choice label={t.replay.title} options={STORM_IDS} value={storm} names={t.replay.storms} onChange={setStorm} />
      <ReplayPlayer key={`${storm}-${String(cues.replay)}`} record={STORMS[storm]} autoPlay={cues.replay > 0} />
    </Section>
  );
}
