#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { type RulableOptions, rulable } from './index';
import * as rules from './rules';
import { isPlainObject } from './utils';

const HELP = `Usage: rulable [rulable.config.js] [options]

Options:
  -o, --out <file>     Write generated CSS to a file instead of stdout
  -h, --help           Show this help message
  -v, --version        Show version number
`;

type RulableArgs = [tokens?: Record<string, unknown>, options?: RulableOptions];

function getVersion(): string {
  const pkgUrl = new URL('../package.json', import.meta.url);
  const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8')) as { version?: string };
  return pkg.version ?? '0.0.0';
}

async function loadRulableArgs(configPath: string): Promise<RulableArgs> {
  const mod = (await import(pathToFileURL(configPath).href)) as {
    default?: unknown;
  };
  const exported = mod.default ?? mod;

  if (typeof exported !== 'function') {
    throw new Error(`Expected a default function export in "${configPath}".`);
  }

  const result = await (
    exported as (ctx: typeof rules) => unknown | Promise<unknown>
  )({ ...rules });

  if (!Array.isArray(result)) {
    throw new Error(
      `Expected config function to return an argument array [tokens, options?] in "${configPath}".`,
    );
  }

  const [tokens, options] = result as [unknown, unknown];

  if (tokens !== undefined && !isPlainObject(tokens)) {
    throw new Error(
      `Expected first element (tokens) to be an object in "${configPath}".`,
    );
  }

  if (options !== undefined && !isPlainObject(options)) {
    throw new Error(
      `Expected second element (options) to be an object in "${configPath}".`,
    );
  }

  return [tokens, options as RulableOptions | undefined];
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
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
  const explicitPath = positionals[0];
  const defaultPath = resolve(cwd, 'rulable.config.js');
  const configPath = explicitPath
    ? resolve(cwd, explicitPath)
    : existsSync(defaultPath)
      ? defaultPath
      : undefined;

  const args: RulableArgs = configPath ? await loadRulableArgs(configPath) : [];
  const css = rulable(...args);

  if (values.out) {
    const outPath = resolve(cwd, values.out);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, `${css}\n`, 'utf8');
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
