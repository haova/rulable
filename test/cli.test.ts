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
  it('reads CSS input via -i with @theme and @options', () => {
    const dir = makeTempDir();
    writeFileSync(
      join(dir, 'style.css'),
      `/*
@options {
  reset: false;
  snap: [0.25rem];
}

@theme light {
  color {
    surface: #ffffff;
    ink: #111111;
  }
  spacing: ratio(0.3rem, 1.5, [sm, md]);
  shadow.md: shadow(8px, $.color.ink, { angle: top-left, altitude: 0, diffusion: 0 });
}

@theme dark {
  color {
    surface: #09090b;
    ink: #f4f4f5;
  }
}
*/
`,
      'utf8',
    );

    const out = runCli(['-i', 'style.css'], dir);

    expect(out).not.toContain('box-sizing: border-box;');
    expect(out).toContain('--color-surface: #ffffff;');
    expect(out).toContain('--spacing-sm: 0.25rem;');
    expect(out).toContain('--spacing-md: 0.5rem;');
    expect(out).toContain('--shadow-md:');
    expect(out).toContain(":root[data-theme='dark']");
  });

  it('supports --in and --out', () => {
    const dir = makeTempDir();
    const outFile = join(dir, 'dist/tokens.css');
    mkdirSync(join(dir, 'styles'), { recursive: true });
    writeFileSync(
      join(dir, 'styles/theme.css'),
      `@options {
  reset: false;
  defaultTheme: brand;
  snap: [0.25rem];
}

@theme brand {
  spacing: ratio(0.3rem, 1.5, [sm, md]);
}
`,
      'utf8',
    );

    const stdout = runCli(['--in', 'styles/theme.css', '--out', outFile], dir);

    expect(stdout).toBe('');
    const css = readFileSync(outFile, 'utf8');
    expect(css).not.toContain('box-sizing: border-box;');
    expect(css).toContain(':root {');
    expect(css).toContain('--spacing-sm: 0.25rem;');
    expect(css).toContain('--spacing-md: 0.5rem;');
  });

  it('updates generated block in-place via markers when -i and -o point to the same file', () => {
    const dir = makeTempDir();
    const file = join(dir, 'style.css');
    writeFileSync(
      file,
      `@options {
  reset: false;
}

@theme light {
  color.bg: #ffffff;
}

/* generated:start */
/* stale css */
/* generated:end */

body {
  background: var(--color-bg);
}
`,
      'utf8',
    );

    const stdout = runCli(['-i', 'style.css', '-o', 'style.css'], dir);
    expect(stdout).toBe('');

    const updated = readFileSync(file, 'utf8');
    expect(updated).toContain('@theme light {');
    expect(updated).toContain('body {\n  background: var(--color-bg);\n}');
    expect(updated).not.toContain('/* stale css */');
    expect(updated).toContain(
      '/* generated:start */\n:root {\n  --color-bg: #ffffff;\n}',
    );
    expect(updated).toContain('/* generated:end */');
  });

  it('appends marker block when -i and -o point to the same file without markers', () => {
    const dir = makeTempDir();
    const file = join(dir, 'style.css');
    writeFileSync(
      file,
      `@options {
  reset: false;
}

@theme light {
  color.bg: #111111;
}
`,
      'utf8',
    );

    runCli(['-i', 'style.css', '-o', 'style.css'], dir);

    const updated = readFileSync(file, 'utf8');
    expect(updated).toContain('@theme light {');
    expect(updated).toContain('/* generated:start */');
    expect(updated).toContain('--color-bg: #111111;');
    expect(updated).toContain('/* generated:end */');
  });

  it('falls back to reset CSS when no input file is given', () => {
    const dir = makeTempDir();
    const out = runCli([], dir);
    expect(out).toContain('box-sizing: border-box;');
  });

  it('fails when input file does not exist', () => {
    const dir = makeTempDir();
    expect(() => runCli(['-i', 'missing.css'], dir)).toThrow();
  });
});
