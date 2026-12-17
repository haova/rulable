#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';
import { rulable } from './index';

const HELP = `Usage: rulable [input.json] [options]

Options:
  -o, --out <file>     Write generated CSS to a file instead of stdout
  -t, --theme <name>   Default theme name (default: "light")
  -s, --snap <step>    Snap dimension unit step, e.g. "0.25rem" (repeatable)
      --no-reset       Omit the built-in CSS reset
  -h, --help           Show this help message
  -v, --version        Show version number
`;

function getVersion(): string {
  const pkgUrl = new URL('../package.json', import.meta.url);
  const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8')) as { version?: string };
  return pkg.version ?? '0.0.0';
}

function main(): void {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      out: { type: 'string', short: 'o' },
      theme: { type: 'string', short: 't' },
      snap: { type: 'string', short: 's', multiple: true },
      reset: { type: 'boolean', default: true },
      'no-reset': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });

  if (values.help) {
    process.stdout.write(HELP);
    return;
  }

  if (values.version) {
    process.stdout.write(`${getVersion()}\n`);
    return;
  }

  const inputPath = positionals[0];
  let tokens: Record<string, unknown> = {};

  if (inputPath) {
    const raw = readFileSync(resolve(process.cwd(), inputPath), 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(`Expected a JSON object in "${inputPath}".`);
    }
    tokens = parsed as Record<string, unknown>;
  }

  const reset = values['no-reset'] ? false : values.reset;
  const css = rulable(tokens, {
    reset,
    defaultTheme: values.theme,
    snap: values.snap,
  });

  if (values.out) {
    const outPath = resolve(process.cwd(), values.out);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, `${css}\n`, 'utf8');
  } else {
    process.stdout.write(`${css}\n`);
  }
}

try {
  main();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`rulable: ${message}\n`);
  process.exitCode = 1;
}
