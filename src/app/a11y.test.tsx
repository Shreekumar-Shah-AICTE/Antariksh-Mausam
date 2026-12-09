/** axe-core over the whole rendered page in each language (contrast is checked from the tokens and in the browser e2e run). */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { RECORDED_READINGS } from '../../shared/data/recorded.js';
import { buildSnapshot } from '../../shared/domain/snapshot.js';
import { first } from '../test/render.js';
import { fakeApi } from '../test/server.js';
import { App } from './App.js';

async function violations(): Promise<string[]> {
  const result = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

describe('accessibility', () => {
  it.each(['English', 'हिन्दी', 'ગુજરાતી'])('has no axe violations in %s', async (language) => {
    fakeApi({ '/api/snapshot': () => buildSnapshot(RECORDED_READINGS, [], new Date().toISOString()) });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { level: 1 });
    await user.click(first(screen.getAllByRole('button', { name: language })));
    expect(await violations()).toEqual([]);
  });

  it('starts with a skip link to the main content', () => {
    fakeApi();
    render(<App />);
    const skip = screen.getAllByRole('link')[0];
    expect(skip).toHaveAttribute('href', '#main');
    expect(document.getElementById('main')).toHaveAttribute('tabindex', '-1');
  });
});
