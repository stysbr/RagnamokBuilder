// @ts-check
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default defineConfig([
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'vendor/**',
      'graphify-out/**',
      'child-theme/**',
      'mcp-server/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      // React Hooks: enforce exhaustive-deps as an error to prevent stale closures.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',

      // SRP soft limits (warnings so existing legacy files don't block CI today).
      'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],

      // Match TypeScript unused-vars conventions (`_` prefix allowed).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['src/**/*.tsx'],
    rules: {
      'max-lines': ['warn', { max: 250, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
    },
  },
  // Boundary & nuance-trap rules for src/Editor/
  {
    files: ['src/Editor/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@admin', '@admin/*', '**/Admin', '**/Admin/**'],
              message: 'src/Editor/ must not import from src/Admin/. Share contracts via src/Editor/shared/.',
            },
            {
              group: ['**/Frontend', '**/Frontend/**'],
              message: 'src/Editor/ must not import from src/Frontend/. Share contracts via src/Editor/shared/.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'warn',
        {
          selector: "CallExpression[callee.name='setTimeout'], CallExpression[callee.object.name='window'][callee.property.name='setTimeout']",
          message: 'Avoid raw setTimeout inside src/Editor/; prefer explicit cleanup or CSS transitions.',
        },
        {
          selector: "CallExpression[callee.name='setInterval'], CallExpression[callee.object.name='window'][callee.property.name='setInterval']",
          message: 'Avoid raw setInterval inside src/Editor/; ensure deterministic cleanup or event-driven updates.',
        },
        {
          selector: "MemberExpression[property.name='innerHTML']",
          message: 'Avoid direct .innerHTML access inside src/Editor/; use React rendering or DOMPurify helpers.',
        },
      ],
    },
  },
  // Ban direct global fetch() in UI shell/controls (use apiClient.ts or bridge.ts).
  {
    files: ['src/Editor/shell/**/*.{ts,tsx}', 'src/Editor/controls/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message: 'Use RagnamoxApiClient (@shared/apiClient) or a dedicated bridge helper instead of raw fetch().',
        },
      ],
    },
  },
  // Temporary scoped warning for legacy local CLI bridge calls until extracted to @shared/bridge.ts.
  {
    files: ['src/Editor/shell/AgentPromptBox.tsx'],
    rules: {
      'no-restricted-globals': [
        'warn',
        {
          name: 'fetch',
          message: 'Legacy local bridge fetch(): migrate to a dedicated HTTP helper in src/Editor/shared/bridge.ts.',
        },
      ],
    },
  },
]);
