import globals from 'globals';
import pluginJs from '@eslint/js';
import pluginSvelte from 'eslint-plugin-svelte';
import pluginPrettier from 'eslint-config-prettier';
import tseslintParser from '@typescript-eslint/parser';
import tseslintPlugin from '@typescript-eslint/eslint-plugin';

export default [
  {
    // Global ignores: build output and generated files.
    ignores: ['.svelte-kit', 'build', 'docs'],
  },
  pluginJs.configs.recommended,
  pluginPrettier,
  ...pluginSvelte.configs['flat/recommended'],
  {
    // Parse <script lang="ts"> inside .svelte files with the TypeScript parser.
    // The svelte parser itself comes from the plugin's flat configs and must
    // stay as languageOptions.parser, so the TS parser nests inside
    // parserOptions.parser.
    files: ['**/*.svelte'],
    languageOptions: {
      parserOptions: {
        parser: tseslintParser,
        project: './tsconfig.json',
        extraFileExtensions: ['.svelte'],
      },
    },
  },
  {
    files: ['**/*.svelte.js', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        parser: tseslintParser,
      },
    },
  },
  {
    plugins: { '@typescript-eslint': tseslintPlugin },
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      '@typescript-eslint/ban-ts-comment': 'off',
      // The base rule misreads TypeScript type signatures, such as callback
      // parameter names in prop types. The typescript-eslint version does not.
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'error',
      // Nearly every page renders trusted, site authored markdown through
      // marked, so the XSS guard on {@html} does not fit this codebase.
      'svelte/no-at-html-tags': 'off',
      // Older pages use unkeyed each blocks throughout.
      'svelte/require-each-key': 'off',
      // Plain local Set, Map, and URLSearchParams used for computation get
      // flagged alongside genuinely reactive state.
      'svelte/prefer-svelte-reactivity': 'off',
      'svelte/prefer-writable-derived': 'off',
      'svelte/no-unused-svelte-ignore': 'off',
      // Query param navigation such as /codex/commands?tab=doctor cannot be
      // expressed as a bare resolve() call.
      'svelte/no-navigation-without-resolve': 'off',
    },
  },
];
