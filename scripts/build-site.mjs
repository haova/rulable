import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { listExamples, runVite } from './examples-shared.mjs';
import { renderMarkdown } from './markdown.mjs';

const outRoot = resolve('dist-site');
const examples = listExamples();

rmSync(outRoot, { recursive: true, force: true });
mkdirSync(outRoot, { recursive: true });

for (const name of examples) {
  runVite([
    'build',
    `examples/${name}`,
    '--base',
    './',
    '--outDir',
    resolve(outRoot, name),
    '--emptyOutDir',
  ]);
}

const readme = readFileSync(resolve('README.md'), 'utf8');
const content = renderMarkdown(readme);

writeFileSync(
  resolve(outRoot, 'index.html'),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>HaoVA Style</title>
    <style>
      :root {
        color-scheme: light dark;
        --bg: #ffffff;
        --fg: #18181b;
        --muted: #52525b;
        --surface: #f4f4f5;
        --border: #e4e4e7;
        --accent: #0f766e;
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #09090b;
          --fg: #f4f4f5;
          --muted: #a1a1aa;
          --surface: #18181b;
          --border: #27272a;
          --accent: #2dd4bf;
        }
      }

      * { box-sizing: border-box; }
      body {
        margin: 0;
        background: var(--bg);
        color: var(--fg);
        font-family: system-ui, -apple-system, sans-serif;
        line-height: 1.65;
      }
      main {
        max-width: 48rem;
        margin: 0 auto;
        padding: 3rem 1.5rem 5rem;
      }
      h1, h2 { line-height: 1.25; }
      h1 { margin: 0 0 0.5rem; font-size: 2rem; }
      h2 {
        margin: 2.5rem 0 0.75rem;
        padding-top: 1.5rem;
        border-top: 1px solid var(--border);
        font-size: 1.35rem;
      }
      p, ul, pre, table { margin: 0 0 1rem; }
      ul { padding-left: 1.35rem; }
      li + li { margin-top: 0.35rem; }
      a { color: var(--accent); }
      code {
        font-family: ui-monospace, SFMono-Regular, monospace;
        font-size: 0.9em;
        background: var(--surface);
        padding: 0.15em 0.35em;
        border-radius: 4px;
      }
      pre {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 6px;
        padding: 1rem;
        overflow-x: auto;
        line-height: 1.5;
      }
      pre code { background: transparent; padding: 0; }
      table { width: 100%; border-collapse: collapse; font-size: 0.95em; }
      th, td {
        text-align: left;
        padding: 0.5rem 0.75rem;
        border: 1px solid var(--border);
      }
      th { background: var(--surface); }
    </style>
  </head>
  <body>
    <main>
${content}
    </main>
  </body>
</html>
`,
);
