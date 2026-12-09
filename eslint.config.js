// Lint is part of the quality bar: strict type-aware rules, small functions and files, no magic
// numbers outside config, accessible JSX, and the layer rules of docs/ARCHITECTURE.md. Zero warnings.
import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const TESTS = ['**/*.test.ts', '**/*.test.tsx', 'tests/**', 'e2e/**', 'src/test/**'];
const SERVER_ONLY = ['@upstash/*', '@google/genai', 'node:*'];

/**
 * One layer: its files may not import the listed modules (globs) or packages. Imports point one way:
 * config ← contracts ← domain ← data ← ports ← adapters, decorators ← services ← http ← routes ← api.
 * The browser (src) uses shared code only.
 */
function layer(files, modules, packages = []) {
  const patterns = modules.map((glob) => ({ group: [glob], message: `This layer may not import ${glob} (see docs/ARCHITECTURE.md).` }));
  if (packages.length > 0)
    patterns.push({ group: packages, message: 'This package is not allowed in this layer.', allowTypeImports: true });
  return { files, ignores: TESTS, rules: { '@typescript-eslint/no-restricted-imports': ['error', { patterns }] } };
}

const OUTSIDE_SHARED = ['**/server/**', '**/src/**', '**/api/**'];

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results', 'node_modules', '.scratch', 'public/sw.js'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.json', './tsconfig.app.json', './tsconfig.tools.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      complexity: ['error', 8],
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true, argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'max-depth': ['error', 3],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 3],
      eqeqeq: 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-magic-numbers': 'off',
      '@typescript-eslint/no-magic-numbers': [
        'error',
        {
          ignore: [0, 1, -1, 2, 100],
          ignoreArrayIndexes: true,
          ignoreDefaultValues: true,
          ignoreEnums: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
          ignoreTypeIndexes: true,
          detectObjects: false,
        },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: false }],
    },
  },
  // JSX markup counts as lines, so components get a little more room than plain functions.
  { files: ['**/*.tsx'], rules: { 'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }] } },
  { files: ['**/*.tsx'], ...jsxA11y.flatConfigs.strict },
  reactHooks.configs.flat['recommended-latest'],
  layer(['shared/config/**'], ['**/contracts/**', '**/domain/**', '**/data/**', ...OUTSIDE_SHARED], [...SERVER_ONLY, 'react', 'zod']),
  layer(['shared/contracts/**'], ['**/domain/**', '**/data/**', ...OUTSIDE_SHARED], [...SERVER_ONLY, 'react']),
  layer(['shared/domain/**'], ['**/data/**', ...OUTSIDE_SHARED], [...SERVER_ONLY, 'react', 'zod']),
  layer(['shared/data/**'], OUTSIDE_SHARED, [...SERVER_ONLY, 'react']),
  layer(
    ['server/ports/**'],
    ['**/adapters/**', '**/decorators/**', '**/services/**', '**/http/**', '**/compose.js', '**/routes.js', '**/src/**', '**/api/**'],
  ),
  layer(
    ['server/adapters/**'],
    ['**/decorators/**', '**/services/**', '**/http/**', '**/compose.js', '**/routes.js', '**/src/**', '**/api/**'],
  ),
  layer(
    ['server/decorators/**'],
    ['**/adapters/**', '**/services/**', '**/http/**', '**/compose.js', '**/routes.js', '**/src/**', '**/api/**'],
  ),
  layer(['server/services/**'], ['**/adapters/**', '**/http/**', '**/compose.js', '**/routes.js', '**/src/**', '**/api/**']),
  layer(
    ['server/http/**'],
    ['**/adapters/**', '**/decorators/**', '**/services/**', '**/compose.js', '**/routes.js', '**/src/**', '**/api/**'],
  ),
  layer(['api/**'], ['**/adapters/**', '**/decorators/**', '**/services/**', '**/http/**', '**/shared/**', '**/src/**']),
  layer(['src/**'], ['**/server/**', '**/api/**'], SERVER_ONLY),
  {
    // Tests, copy dictionaries, named limits and tool configs may use literal numbers and run long.
    files: [...TESTS, 'shared/config/**', 'src/i18n/**', '*.config.ts', '*.config.js'],
    rules: {
      '@typescript-eslint/no-magic-numbers': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      'max-lines-per-function': 'off',
      'max-lines': 'off',
    },
  },
  { files: ['**/*.js'], ...tseslint.configs.disableTypeChecked },
);
