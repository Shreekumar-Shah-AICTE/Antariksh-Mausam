/** Renders a component inside the app's providers. */
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { PrefsProvider } from '../state/prefs.js';
import { StageProvider } from '../state/stage.js';

export const renderInApp = (ui: ReactElement) =>
  render(
    <PrefsProvider>
      <StageProvider>{ui}</StageProvider>
    </PrefsProvider>,
  );

/** The first match, or a clear failure (getAllBy* already throws when there are none). */
export function first<T>(items: readonly T[]): T {
  const [item] = items;
  if (item === undefined) throw new Error('expected at least one match');
  return item;
}
