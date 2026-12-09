import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RECORDED_READINGS } from '../../shared/data/recorded.js';
import { buildSnapshot } from '../../shared/domain/snapshot.js';
import { renderInApp } from '../test/render.js';
import { fakeApi } from '../test/server.js';
import { LatestAlerts } from './alerts/LatestAlerts.js';
import { Learn } from './learn/Learn.js';
import { AntarikshRadio } from './radio/AntarikshRadio.js';
import { StormReplay } from './replay/StormReplay.js';
import { Tour } from './tour/Tour.js';

const snapshot = buildSnapshot(RECORDED_READINGS, [], new Date().toISOString());
const script = {
  lang: 'en',
  style: 'radio',
  basedOn: snapshot.generatedAt,
  sources: ['noaa-swpc'],
  by: 'gemini',
  turns: [
    { speaker: 'host', text: 'Good evening, India. Space is calm.' },
    { speaker: 'scientist', text: 'Kp is low tonight.' },
  ],
};

describe('Antariksh Radio', () => {
  it('writes the bulletin, shows the transcript and plays the voice', async () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:wav', revokeObjectURL: () => undefined }));
    const calls = fakeApi({
      '/api/radio': () => script,
      '/api/speak': () => new Response(new Uint8Array([82, 73, 70, 70]), { headers: { 'content-type': 'audio/wav' } }),
    });
    const user = userEvent.setup();
    renderInApp(<AntarikshRadio snapshot={snapshot} />);
    await user.click(screen.getByRole('button', { name: /play/iu }));
    expect(await screen.findByText('Good evening, India. Space is calm.')).toBeInTheDocument();
    await waitFor(() => {
      expect(calls.map((c) => c.path)).toContain('/api/speak');
    });
    expect(calls.find((c) => c.path === '/api/radio')?.body).toMatchObject({ lang: 'en', style: 'radio' });
  });
});

describe('storm replay', () => {
  it('scrubs through the storm with a labelled slider', () => {
    renderInApp(<StormReplay />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuetext');
    const before = slider.getAttribute('aria-valuetext');
    fireEvent.change(slider, { target: { value: '100' } });
    expect(slider.getAttribute('aria-valuetext')).not.toBe(before);
  });
});

describe('quiz', () => {
  it('tells you whether an answer is right, in words', async () => {
    const user = userEvent.setup();
    renderInApp(<Learn />);
    await user.click(screen.getByRole('button', { name: 'Start the quiz' }));
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    const first = screen.getAllByRole('button', { pressed: false })[0];
    if (first === undefined) throw new Error('no quiz option');
    await user.click(first);
    expect(status).not.toBeEmptyDOMElement();
    expect(first).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('tour', () => {
  it('is a modal dialog that closes', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderInApp(<Tour onClose={onClose} />);
    expect(screen.getByRole('dialog')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /skip|close/iu }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('latest NOAA messages', () => {
  it('lists each message word for word with its source and time, and asks the assistant to explain one', async () => {
    expect(snapshot.alerts.length).toBeGreaterThan(0);
    const onAsk = vi.fn();
    const user = userEvent.setup();
    renderInApp(<LatestAlerts alerts={snapshot.alerts} onAsk={onAsk} />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(snapshot.alerts.length);
    const [firstAlert] = snapshot.alerts;
    if (firstAlert === undefined) throw new Error('no alert');
    expect(screen.getByText(firstAlert.value.title)).toHaveAttribute('lang', 'en');
    expect(items[0]).toHaveTextContent(/NOAA Space Weather Prediction Center/u);
    const [explain] = screen.getAllByRole('button', { name: /explain this/iu });
    if (explain === undefined) throw new Error('no button');
    expect(explain).toHaveAccessibleDescription(new RegExp(firstAlert.value.code, 'u'));
    await user.click(explain);
    expect(onAsk).toHaveBeenCalledWith(expect.stringContaining(firstAlert.value.title));
  });

  it('says so plainly when NOAA has issued nothing recently', () => {
    renderInApp(<LatestAlerts alerts={[]} onAsk={vi.fn()} />);
    expect(screen.queryByRole('list')).toBeNull();
    expect(document.body).toHaveTextContent(/issued no alerts/iu);
  });
});
