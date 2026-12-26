import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

const CODE_RULES = {
  eqeqeq: 'error',
  'no-var': 'error',
  'prefer-const': 'error',
  'no-param-reassign': 'error',
  'no-shadow': 'error',

  'id-length': ['error', { min: 2, exceptions: ['_'] }],
  'no-nested-ternary': 'error',
  'object-shorthand': 'error',
  'prefer-template': 'error',

  complexity: ['error', 8],
  'max-depth': ['error', 2],
  'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
  'max-params': ['error', 3],
};

export default defineConfig([
  { ignores: ['.output/', '.wxt/'] },
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: CODE_RULES,
  },
  {
    files: ['src/**/*.{ts,svelte}', '*.config.ts'],
    extends: [js.configs.recommended, ts.configs.recommended, svelte.configs.recommended],
    languageOptions: { globals: globals.browser, parserOptions: { parser: ts.parser } },
    rules: {
      ...CODE_RULES,
      // TypeScript already finds these, and knows the types
      'no-undef': 'off',
    },
  },
  {
    // Properties of a component are declared with `let`
    files: ['src/**/*.svelte'],
    rules: { 'prefer-const': 'off', 'svelte/prefer-const': ['error', { destructuring: 'all' }] },
  },
  {
    // The global scope is only typed with `var`
    files: ['src/review/global.ts'],
    rules: { 'no-var': 'off' },
  },
  {
    // Chrome loads these as plain scripts that share one scope, so each file lists
    // what it takes from the others (`global`) and what it gives them (`exported`).
    files: ['extension/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, ...globals.webextensions },
    },
  },
  {
    files: ['extension/background.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    files: ['tests/**/*.js', 'scripts/**/*.js', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  { ignores: ['extension/vendor/'] },
  prettier,
  // eslint-config-prettier turns `curly` off; the "all" form is safe with Prettier.
  { files: ['**/*.{js,ts,svelte}'], rules: { curly: ['error', 'all'] } },
]);
