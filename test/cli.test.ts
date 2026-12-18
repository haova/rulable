import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const CLI_PATH = resolve(import.meta.dirname, '../dist/cli.js');
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'rulable-cli-'));
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ type: 'module' }),
    'utf8',
  );
  tempDirs.push(dir);
  return dir;
}

function runCli(args: string[], cwd: string): string {
  return execFileSync(process.execPath, [CLI_PATH, ...args], {
    cwd,
    encoding: 'utf8',
  });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('rulable CLI', () => {
  it('loads rulable.config.js returning [tokens, options] with rule functions', () => {
    const dir = makeTempDir();
    writeFileSync(
      join(dir, 'rulable.config.js'),
      `export default ({ inherit, ratio, shadow }) => [
  {
    light: {
      color: { surface: '#ffffff', ink: '#111111' },
      spacing: ratio('0.3rem', 1.5, ['sm', 'md']),
      shadow: {
        md: shadow('8px', '$.color.ink', { angle: 'top-left', altitude: 0, diffusion: 0 }),
      },
    },
    dark: inherit('$light', {
      color: { surface: '#09090b', ink: '#f4f4f5' },
    }),
  },
  {
    reset: false,
    snap: ['0.25rem'],
  },
];
`,
      'utf8',
    );

    const out = runCli([], dir);

    expect(out).not.toContain('box-sizing: border-box;');
    expect(out).toContain('--color-surface: #ffffff;');
    expect(out).toContain('--spacing-sm: 0.25rem;');
    expect(out).toContain('--spacing-md: 0.5rem;');
    expect(out).toContain('--shadow-md:');
    expect(out).toContain(":root[data-theme='dark']");
  });

  it('supports explicit config path and --out', () => {
    const dir = makeTempDir();
    const outFile = join(dir, 'dist/tokens.css');
    mkdirSync(join(dir, 'configs'), { recursive: true });
    writeFileSync(
      join(dir, 'configs/theme.js'),
      `export default async ({ ratio }) => [
  {
    brand: {
      spacing: ratio('0.3rem', 1.5, ['sm', 'md']),
    },
  },
  {
    reset: false,
    defaultTheme: 'brand',
    snap: ['0.25rem'],
  },
];
`,
      'utf8',
    );

    const stdout = runCli(['configs/theme.js', '--out', outFile], dir);

    expect(stdout).toBe('');
    const css = readFileSync(outFile, 'utf8');
    expect(css).not.toContain('box-sizing: border-box;');
    expect(css).toContain(':root {');
    expect(css).toContain('--spacing-sm: 0.25rem;');
    expect(css).toContain('--spacing-md: 0.5rem;');
  });

  it('falls back to reset CSS when no rulable.config.js exists', () => {
    const dir = makeTempDir();
    const out = runCli([], dir);
    expect(out).toContain('box-sizing: border-box;');
  });

  it('fails when default export is not a function', () => {
    const dir = makeTempDir();
    writeFileSync(
      join(dir, 'rulable.config.js'),
      'export default [{ light: { color: { a: "#fff" } } }];\n',
      'utf8',
    );

    expect(() => runCli([], dir)).toThrow(
      /Expected a default function export/,
    );
  });

  it('fails when config function does not return an array', () => {
    const dir = makeTempDir();
    writeFileSync(
      join(dir, 'rulable.config.js'),
      'export default () => ({ light: { color: { a: "#fff" } } });\n',
      'utf8',
    );

    expect(() => runCli([], dir)).toThrow(
      /Expected config function to return an argument array/,
    );
  });
});
