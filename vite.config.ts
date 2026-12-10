import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { z } from 'zod';

const VercelConfig = z.object({
  headers: z.array(
    z.object({
      source: z.string(),
      headers: z.array(z.object({ key: z.string(), value: z.string() })),
    }),
  ),
});

/** The production headers from vercel.json, so `vite preview` and the browser tests run under the same CSP. */
function productionHeaders(): Record<string, string> {
  const text = readFileSync(new URL('vercel.json', import.meta.url), 'utf8');
  const config = VercelConfig.parse(JSON.parse(text));
  const rule = config.headers.find(({ source }) => source === '/(.*)');
  return Object.fromEntries((rule?.headers ?? []).map(({ key, value }) => [key, value]));
}

export default defineConfig({
  plugins: [react()],
  preview: { headers: productionHeaders() },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 250,
    rolldownOptions: {
      output: {
        // Libraries change less often than the app, so they get their own long-cached files.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'zod', test: /node_modules[\\/]zod[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    reporters: ['default', ['json', { outputFile: 'coverage/test-results.json' }]],
    css: { include: [/styles[\\/].*\.css/u] },
    projects: [
      {
        extends: true,
        test: { name: 'node', environment: 'node', include: ['shared/**/*.test.ts', 'server/**/*.test.ts', 'tests/**/*.test.ts'] },
      },
      {
        extends: true,
        test: { name: 'dom', environment: 'jsdom', include: ['src/**/*.test.ts', 'src/**/*.test.tsx'], setupFiles: ['src/test/setup.ts'] },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'json-summary'],
      // The floor CI enforces; raise it as tests are added, never lower it.
      thresholds: { statements: 93, branches: 77, functions: 91, lines: 95 },
      include: ['src/**/*.{ts,tsx}', 'server/**/*.ts', 'shared/**/*.ts', 'api/**/*.ts'],
      exclude: ['**/*.test.{ts,tsx}', 'src/test/**', 'server/test/**', 'shared/test/**', 'src/main.tsx', 'src/vite-env.d.ts'],
    },
  },
});
