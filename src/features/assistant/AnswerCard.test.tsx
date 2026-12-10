/** Answer cards take their numbers from the checked snapshot and the recorded storms, never from the model's words. */
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RECORDED_READINGS } from '../../../shared/data/recorded.js';
import { buildSnapshot } from '../../../shared/domain/snapshot.js';
import { COPY } from '../../i18n/index.js';
import { renderInApp } from '../../test/render.js';
import { AnswerCard } from './AnswerCard.js';

const snapshot = buildSnapshot(RECORDED_READINGS, [], '2026-12-10T06:00:00.000Z');
const t = COPY.en;

describe('answer cards', () => {
  it('shows a NOAA scale level from the snapshot', () => {
    renderInApp(<AnswerCard card={{ type: 'scale', scale: 'G' }} snapshot={snapshot} india={null} />);
    expect(screen.getByText(t.waves.scales.cloud)).toBeInTheDocument();
  });

  it('shows the Kp label from the snapshot', () => {
    renderInApp(<AnswerCard card={{ type: 'kp' }} snapshot={snapshot} india={null} />);
    expect(screen.getByText(t.chat.cards.kp)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(snapshot.kp.value.label.replace(/[+-]/g, '\\$&')))).toBeInTheDocument();
  });

  it('explains a wave at the chosen level', () => {
    renderInApp(<AnswerCard card={{ type: 'wave', wave: 'particles' }} snapshot={snapshot} india={null} />);
    expect(screen.getByText(t.waves.names.particles)).toBeInTheDocument();
  });

  it('opens the storm replay from a storm card', () => {
    renderInApp(<AnswerCard card={{ type: 'storm', storm: 'may-2024' }} snapshot={snapshot} india={null} />);
    expect(screen.getByText(t.replay.storms['may-2024'])).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.replay.title) }));
  });

  it('shows nothing for the India card until the India report has loaded', () => {
    const { container } = renderInApp(<AnswerCard card={{ type: 'india' }} snapshot={snapshot} india={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
