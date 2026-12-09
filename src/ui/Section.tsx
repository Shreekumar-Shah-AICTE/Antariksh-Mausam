/** A page section with a focusable heading, so "show section" can move screen-reader focus too. */
import type { ReactNode } from 'react';
import type { SectionId } from '../../shared/contracts/assistant.js';

interface Props {
  readonly id: SectionId;
  readonly title: string;
  readonly intro?: string;
  readonly children: ReactNode;
}

export function Section({ id, title, intro, children }: Props) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} tabIndex={-1}>
        {title}
      </h2>
      {intro === undefined ? null : <p className="intro">{intro}</p>}
      {children}
    </section>
  );
}
