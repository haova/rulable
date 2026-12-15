import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { exampleDir, listExamples, runVite } from './examples-shared.mjs';

const rawArgs = process.argv.slice(2);
const hasName = rawArgs[0] && !rawArgs[0].startsWith('-');
const name = hasName ? rawArgs[0] : 'showcase';
const extraArgs = hasName ? rawArgs.slice(1) : rawArgs;

if (!existsSync(resolve(exampleDir(name), 'index.html'))) {
  const available = listExamples();
  console.error(`Unknown example: "${name}".`);
  console.error(
    `Available examples: ${available.length ? available.join(', ') : '(none)'}`,
  );
  process.exit(1);
}

runVite([exampleDir(name), ...extraArgs]);
