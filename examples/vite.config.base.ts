import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type Plugin, defineConfig } from 'vite';
import {
  type Style,
  createStyle,
  emit,
  parse,
} from '../src/index.ts';

const VIRTUAL_ID = 'virtual:rulable.css';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;

function createColorUtilities(defaultStyle?: Style): string {
  if (!defaultStyle) return '';

  const prefixes = [
    ['bg', 'background-color'],
    ['text', 'color'],
    ['border', 'border-color'],
  ] as const;

  const blocks: string[] = [];
  for (const key of Object.keys(defaultStyle)) {
    if (!key.startsWith('color.')) continue;
    const name = key.slice('color.'.length).replace(/\./g, '-');
    for (const [prefix, prop] of prefixes) {
      blocks.push(`.${prefix}-${name} {\n  ${prop}: var(--color-${name});\n}`);
    }
  }
  return blocks.join('\n\n');
}

function stripAtRules(source: string): string {
  const headerRe = /@(?:theme|options)(?:\s+[^{\n;]+?)?\s*\{/g;
  let out = '';
  let cursor = 0;

  for (let match = headerRe.exec(source); match; match = headerRe.exec(source)) {
    const start = match.index;
    let i = headerRe.lastIndex - 1;
    let depth = 0;
    for (; i < source.length; i++) {
      if (source[i] === '{') depth++;
      else if (source[i] === '}' && --depth === 0) {
        i++;
        break;
      }
    }
    out += source.slice(cursor, start);
    cursor = i;
    headerRe.lastIndex = i;
  }

  return out + source.slice(cursor);
}

function rulablePlugin(cssPath: string): Plugin {
  const resolvedPath = resolve(cssPath);

  return {
    name: 'rulable-example',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return;
      this.addWatchFile(resolvedPath);
      const source = readFileSync(resolvedPath, 'utf8');
      const { config, options } = parse(source);
      const { defaultTheme = 'light' } = options;
      const style = createStyle(config, options);
      const defaultStyle = style[defaultTheme] ?? Object.values(style)[0];
      return [emit(style, options), createColorUtilities(defaultStyle)]
        .filter(Boolean)
        .join('\n\n');
    },
    async handleHotUpdate({ file, server }) {
      if (resolve(file) !== resolvedPath) return;
      const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
      if (mod) {
        server.moduleGraph.invalidateModule(mod);
        await server.reloadModule(mod);
      }
    },
    transform(code, id) {
      if (
        /\.css($|\?)/.test(id) &&
        (code.includes('@theme') || code.includes('@options'))
      ) {
        return stripAtRules(code);
      }
    },
  };
}

export function createExampleConfig(cssPath: string) {
  return defineConfig({
    server: {
      watch: { usePolling: true, interval: 1000 },
    },
    plugins: [rulablePlugin(cssPath)],
  });
}
