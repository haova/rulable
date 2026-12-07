import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
export const EXAMPLES_DIR = resolve(rootDir, 'examples');
export const VITE_BIN = resolve(rootDir, 'node_modules/vite/bin/vite.js');

export function listExamples() {
  if (!existsSync(EXAMPLES_DIR)) return [];
  return readdirSync(EXAMPLES_DIR, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        existsSync(resolve(EXAMPLES_DIR, entry.name, 'index.html')),
    )
    .map((entry) => entry.name)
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
