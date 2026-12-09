/** Moves the page to a section and puts keyboard focus on its heading, so screen readers follow. */
import type { SectionId } from '../../shared/contracts/assistant.js';

export const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function showSection(id: SectionId): void {
  const section = document.getElementById(id);
  if (section === null) return;
  section.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  section.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true });
}
