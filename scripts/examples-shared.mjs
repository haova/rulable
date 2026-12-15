import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
export const EXAMPLES_DIR = resolve(rootDir, 'examples');
const STANDALONE = ['showcase'];

export function exampleDir(name) {
  return STANDALONE.includes(name)
    ? resolve(rootDir, name)
    : resolve(EXAMPLES_DIR, name);
}
export const VITE_BIN = resolve(rootDir, 'node_modules/vite/bin/vite.js');

export function listExamples() {
  const nested = existsSync(EXAMPLES_DIR)
    ? readdirSync(EXAMPLES_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    : [];

  return [...nested, ...STANDALONE]
    .filter((name) => existsSync(resolve(exampleDir(name), 'index.html')))
    .sort();
}

export function runVite(args) {
  const result = spawnSync(process.execPath, [VITE_BIN, ...args], {
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
