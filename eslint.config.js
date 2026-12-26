import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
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
    },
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
  { files: ['**/*.js'], rules: { curly: ['error', 'all'] } },
]);
