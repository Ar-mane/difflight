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
    files: ['{src,preview}/**/*.{ts,svelte}', '*.config.ts'],
    extends: [js.configs.recommended, ts.configs.recommended, svelte.configs.recommended],
    languageOptions: { globals: globals.browser, parserOptions: { parser: ts.parser } },
    rules: {
      ...CODE_RULES,
      // TypeScript already finds these, and knows the types
      'no-undef': 'off',
    },
  },
  {
    // The preview is for development only: it never goes in the extension
    files: ['src/**/*.{ts,svelte}'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['**/preview/**'] }] },
  },
  {
    // Properties of a component are declared with `let`
    files: ['src/**/*.svelte'],
    rules: { 'prefer-const': 'off', 'svelte/prefer-const': ['error', { destructuring: 'all' }] },
  },
  {
    // A test reads answers of any shape, and lists its steps
    files: ['src/**/*.test.ts', 'src/test/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
  {
    // The global scope is only typed with `var`
    files: ['src/review/global.ts'],
    rules: { 'no-var': 'off' },
  },
  {
    files: ['scripts/**/*.js', 'preview/**/*.js', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  prettier,
  // eslint-config-prettier turns `curly` off; the "all" form is safe with Prettier.
  { files: ['**/*.{js,ts,svelte}'], rules: { curly: ['error', 'all'] } },
]);
