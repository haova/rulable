import UnoCSS from 'unocss/vite';
import { defineConfig } from 'vite';
import { globSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const examplesDir = fileURLToPath(new URL('.', import.meta.url));
const srcFiles = globSync('../src/**/*.ts', { cwd: examplesDir }).map((file) =>
  resolve(examplesDir, file),
);

export function createExampleConfig(exampleDirUrl: string) {
  return defineConfig({
    server: {
      watch: { usePolling: true, interval: 1000 },
    },
    plugins: [
      UnoCSS({
        configFile: fileURLToPath(new URL('./uno.config.ts', exampleDirUrl)),
        configDeps: srcFiles,
      }),
    ],
  });
}
