#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';
import { parse, rulable } from './index.ts';

const HELP = `Usage: rulable [options]

Options:
  -i, --in <file>      Input CSS file containing @theme / @options
  -o, --out <file>     Write generated CSS to a file instead of stdout
  -h, --help           Show this help message
  -v, --version        Show version number
`;

const START_MARKER = '/* generated:start */';
const END_MARKER = '/* generated:end */';

function injectGeneratedCSS(source: string, css: string): string {
  const block = `${START_MARKER}\n${css}\n${END_MARKER}`;
  const startIdx = source.indexOf(START_MARKER);
  const endIdx = source.indexOf(END_MARKER);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    return (
      source.slice(0, startIdx) +
      block +
      source.slice(endIdx + END_MARKER.length)
    );
  }

  const trimmed = source.trimEnd();
  return trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
}

function getVersion(): string {
  const pkgUrl = new URL('../package.json', import.meta.url);
  const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8')) as { version?: string };
  return pkg.version ?? '0.0.0';
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      in: { type: 'string', short: 'i' },
      out: { type: 'string', short: 'o' },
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

  const cwd = process.cwd();
  const inputArg = values.in ?? positionals[0];
  const inputPath = inputArg ? resolve(cwd, inputArg) : undefined;
  let source = '';
  let css: string;

  if (inputPath) {
    source = readFileSync(inputPath, 'utf8');
    const { config, options } = parse(source);
    css = rulable(config, options);
  } else {
    css = rulable();
  }

  if (values.out) {
    const outPath = resolve(cwd, values.out);
    mkdirSync(dirname(outPath), { recursive: true });
    const output =
      inputPath && outPath === inputPath
        ? injectGeneratedCSS(source, css)
        : `${css}\n`;
    writeFileSync(outPath, output, 'utf8');
  } else {
    process.stdout.write(`${css}\n`);
  }
}

try {
  await main();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`rulable: ${message}\n`);
  process.exitCode = 1;
}
