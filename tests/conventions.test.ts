/** Architecture and safety rules, checked over the source tree so they can't drift. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const SKIP = new Set(['node_modules', 'dist', 'coverage', '.git', '.vercel', '.scratch', 'playwright-report', 'test-results']);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const files = walk(ROOT).map((path) => ({ path: relative(ROOT, path), text: readFileSync(path, 'utf8') }));
const code = files.filter((f) => /\.(ts|tsx)$/u.test(f.path) && !/\.test\.tsx?$/u.test(f.path));
const inside = (dir: string) => code.filter((f) => f.path.startsWith(`${dir}/`));
const imports = (text: string) => [...text.matchAll(/from '([^']+)'/gu)].map((m) => m[1] ?? '');

describe('layers', () => {
  it('shared/ depends on nothing in server/ or src/', () => {
    const bad = inside('shared').filter((f) => imports(f.text).some((p) => /\/(server|src)\//u.test(p)));
    expect(bad.map((f) => f.path)).toEqual([]);
  });

  it('the browser app never imports server code', () => {
    const bad = inside('src').filter((f) => imports(f.text).some((p) => p.includes('/server/')));
    expect(bad.map((f) => f.path)).toEqual([]);
  });

  it('domain code is pure: no I/O, no clock, no randomness', () => {
    const bad = inside('shared/domain').filter((f) => /\b(fetch|Date\.now|Math\.random|process\.)/u.test(f.text));
    expect(bad.map((f) => f.path)).toEqual([]);
  });

  it('API files are one-line adapters onto the routes', () => {
    for (const f of inside('api')) {
      expect(f.text).toContain('liveRoutes()');
      expect(f.text.split('\n').length).toBeLessThanOrEqual(6);
    }
  });
});

describe('safety', () => {
  it('reads the environment only where the server is wired (and in tool configs), never in app or domain code', () => {
    const wiring = ['server/routes.ts', 'playwright.config.ts', 'e2e/app.spec.ts'];
    const bad = code.filter((f) => f.text.includes('process.env') && !wiring.includes(f.path));
    expect(bad.map((f) => f.path)).toEqual([]);
  });

  it('never injects raw HTML or evaluates strings', () => {
    const bad = inside('src').filter((f) => /dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\(|new Function\(/u.test(f.text));
    expect(bad.map((f) => f.path)).toEqual([]);
  });

  it('contains no key-shaped strings', () => {
    const key = /AIza[0-9A-Za-z_-]{30,}|gh[pous]_[0-9A-Za-z]{30,}|github_pat_[0-9A-Za-z_]{30,}|sk-[0-9A-Za-z]{30,}/u;
    expect(files.filter((f) => key.test(f.text)).map((f) => f.path)).toEqual([]);
  });

  it('keeps every source file under 200 lines', () => {
    const long = code.filter(
      (f) => !f.path.startsWith('src/i18n/') && !f.path.startsWith('shared/data/') && f.text.split('\n').length > 200,
    );
    expect(long.map((f) => f.path)).toEqual([]);
  });
});
