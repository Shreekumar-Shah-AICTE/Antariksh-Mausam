import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RECORDED_AT, RECORDED_FEEDS, RECORDED_READINGS } from '../../shared/data/recorded.js';
import { buildSnapshot } from '../../shared/domain/snapshot.js';
import { first } from '../test/render.js';
import { fakeApi } from '../test/server.js';
import { App } from './App.js';

const live = () => buildSnapshot(RECORDED_READINGS, [], new Date().toISOString());

describe('the app', () => {
  it('shows the recorded sample, clearly marked, when the network is down', async () => {
    fakeApi();
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/today/iu);
    await waitFor(() => {
      expect(document.body).toHaveTextContent(/recorded/iu);
    });
    expect(RECORDED_FEEDS.length).toBeGreaterThan(0);
    expect(RECORDED_AT).toMatch(/Z$/u);
  });

  it('renders live data and every section in story order', async () => {
    fakeApi({ '/api/snapshot': live });
    render(<App />);
    await screen.findByRole('heading', { level: 1 });
    const ids = [...document.querySelectorAll('main > section[id]')].map((s) => s.id);
    expect(ids.slice(0, 2)).toEqual(['now', 'waves']);
    expect(ids).toEqual(expect.arrayContaining(['india', 'replay', 'radio', 'learn']));
  });

  it('switches to Hindi and Gujarati, and remembers the choice', async () => {
    fakeApi({ '/api/snapshot': live });
    const user = userEvent.setup();
    render(<App />);
    const languages = screen.getAllByRole('group')[0];
    if (languages === undefined) throw new Error('no language group');
    await user.click(within(languages).getByRole('button', { name: 'हिन्दी' }));
    expect(document.documentElement.lang).toBe('hi-IN');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('आज');
    await user.click(within(languages).getByRole('button', { name: 'ગુજરાતી' }));
    expect(document.documentElement.lang).toBe('gu-IN');
    expect(window.localStorage.getItem('antariksh.lang')).toBe('gu');
  });

  it('asks the assistant and shows the answer with its source line', async () => {
    const calls = fakeApi({
      '/api/snapshot': live,
      '/api/chat': () => ({
        text: 'Space is quiet: Kp is low.',
        cards: [{ type: 'kp' }],
        actions: [],
        kind: 'our-explanation',
        sources: ['noaa-swpc', 'antariksh'],
        basedOn: new Date().toISOString(),
        by: 'gemini',
      }),
    });
    const user = userEvent.setup();
    render(<App />);
    await user.click(first(screen.getAllByRole('button', { name: 'Is there a space storm today?' })));
    expect(await screen.findByText('Space is quiet: Kp is low.')).toBeInTheDocument();
    const chat = calls.find((call) => call.path === '/api/chat');
    expect(chat?.body).toMatchObject({ lang: 'en', messages: [{ role: 'user', text: 'Is there a space storm today?' }] });
  });

  it('opens presenter mode and moves with the arrow keys', async () => {
    fakeApi({ '/api/snapshot': live });
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /presenter/iu }));
    expect(screen.getByRole('region', { name: /presenter/iu })).toHaveTextContent('1');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('region', { name: /presenter/iu })).toHaveTextContent('2');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: /presenter/iu })).toBeNull();
  });
});
