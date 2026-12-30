import { defaultServerConditions, defineConfig } from 'vite-plus';
import pluginQuery from '@tanstack/eslint-plugin-query';

const compose = 'docker compose --env-file apps/api/.env -f compose.dev.yaml';

export default defineConfig({
  resolve: { tsconfigPaths: true },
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
        files: ['apps/web/src/**/*.tsx', 'apps/web/src/**/*.jsx'],
        jsPlugins: ['eslint-plugin-i18next'],
        rules: {
          'i18next/no-literal-string': [
            'warn',
            {
              mode: 'jsx-only',
              'should-validate-template': true,
              words: { exclude: ['ShipVerdict'] },
              'jsx-attributes': {
                include: [
                  'alt',
                  'aria-label',
                  'title',
                  'placeholder',
                  'label',
                  'description',
                  'error',
                  'message',
                ],
              },
            },
          ],
        },
      },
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
    tasks: {
      dev: {
        dependsOn: ['db'],
        command:
          'vp run --no-cache --parallel --log labeled -F @shipverdict/web -F @shipverdict/api dev',
        cache: false,
      },
      web: { command: 'vp run --no-cache @shipverdict/web#dev', cache: false },
      api: { command: 'vp run --no-cache @shipverdict/api#dev', cache: false },
      db: { command: `${compose} up -d --wait postgres`, cache: false },
      'db:stop': { command: `${compose} stop postgres`, cache: false },
      'db:logs': { command: `${compose} logs -f postgres`, cache: false },
      migrate: { command: 'vp run --no-cache @shipverdict/api#db:migrate', cache: false },
      generate: { command: 'vp run --no-cache @shipverdict/api#db:generate', cache: false },
    },
  },
});
