/** The provenance line under every number: what kind of statement it is, who measured it, and when. */
import { SOURCES } from '../../shared/config/sources.js';
import type { Fact } from '../../shared/contracts/provenance.js';
import { istDayTime } from '../format.js';
import { usePrefs } from '../state/prefs.js';

export function Provenance({ fact }: { readonly fact: Pick<Fact<unknown>, 'source' | 'at' | 'kind'> }) {
  const { t } = usePrefs();
  const source = SOURCES[fact.source];
  return (
    <p className="prov">
      <span className={`kind kind-${fact.kind}`}>{t.kinds[fact.kind]}</span>
      <span aria-hidden="true"> · </span>
      <a href={source.url} target="_blank" rel="noreferrer">
        <span className="sr-only">{t.source}: </span>
        {source.name}
      </a>
      <span aria-hidden="true"> · </span>
      <time dateTime={fact.at}>{istDayTime(fact.at)} IST</time>
    </p>
  );
}
