import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import { defaultClientConditions, defineConfig, type PluginOption } from 'vite-plus';
import { tanstackRouter } from '@tanstack/router-plugin/vite';

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  resolve: {
    tsconfigPaths: true,
    conditions:
      command === 'serve' && isPreview !== true
        ? [...defaultClientConditions, 'shipverdict-source']
        : undefined,
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
  plugins: [
    tanstackRouter({
      target: 'react',
      routeFileIgnorePattern: '\\.test\\.tsx?$',
      autoCodeSplitting: true,
    }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ] as PluginOption[],
}));
