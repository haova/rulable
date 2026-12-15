import vue from '@vitejs/plugin-vue';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const docsDir = fileURLToPath(new URL('../docs', import.meta.url));
const docRoutes = readdirSync(docsDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => `/docs/${file.replace(/\.md$/, '')}/`);

export default defineConfig(({ command }) => ({
  root,
  base: command === 'build' ? '/showcase/' : '/',
  build: {
    outDir: fileURLToPath(new URL('../dist-site/showcase', import.meta.url)),
    emptyOutDir: true,
  },
  server: {
    watch: { usePolling: true, interval: 1000 },
  },
  plugins: [vue()],
  ssgOptions: {
    script: 'async',
    formatting: 'minify',
    includedRoutes(paths) {
      return paths.flatMap((path) =>
        path === '/docs/:name/' ? docRoutes : path,
      );
    },
  },
}));
