import babel from '@rolldown/plugin-babel';
import stylex from '@stylexjs/unplugin';
import { redact } from '@tanstack/redact/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    stylex.vite({ runtimeInjection: false, useCSSLayers: true }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    ...(process.env.RENDERER === 'react-dom' ? [] : [redact()]),
  ],
  define: {
    __RENDERER__: JSON.stringify(process.env.RENDERER === 'react-dom' ? 'React DOM' : 'Redact'),
    __RELEASE__: JSON.stringify(process.env.GITHUB_SHA ?? 'local'),
  },
  build: { manifest: true, target: 'es2022' },
});
