import { defaultServerConditions, defineConfig } from 'vite-plus';
import pluginQuery from '@tanstack/eslint-plugin-query';

export default defineConfig({
  ssr: { resolve: { conditions: [...defaultServerConditions, 'shipverdict-source'] } },
  staged: {
    '*': 'vp check --fix',
  },
  fmt: {
    singleQuote: true,
    ignorePatterns: ['dist/**', '**/routeTree.gen.ts'],
  },
  lint: {
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    rules: {
      'vite-plus/prefer-vite-plus-imports': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: ['dist/**', '**/routeTree.gen.ts'],
    overrides: [
      {
        files: ['apps/web/**'],
        plugins: ['react', 'typescript'],
        jsPlugins: [
          { name: 'tanstack-router', specifier: '@tanstack/eslint-plugin-router' },
          '@tanstack/eslint-plugin-query',
        ],
        rules: {
          'react/rules-of-hooks': 'error',
          'react/only-export-components': [
            'warn',
            {
              allowConstantExport: true,
              customHOCs: [
                'createFileRoute',
                'createLazyFileRoute',
                'createRootRoute',
                'createRootRouteWithContext',
              ],
            },
          ],
          ...pluginQuery.configs.recommended.rules,
          'tanstack-router/create-route-property-order': 'warn',
          'tanstack-router/route-param-names': 'error',
        },
      },
    ],
  },
  run: {
    cache: true,
  },
});
