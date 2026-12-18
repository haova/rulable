import { type Plugin, defineConfig } from 'vite';
import {
  type RulableOptions,
  createStyle,
  rulable,
} from '../src/index';
import { flattenVars, parseSnap, replaceMediaVars } from '../src/css';
import { isPlainObject } from '../src/utils';

const VIRTUAL_ID = 'virtual:rulable.css';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;

function createColorUtilities(defaultTokens?: Record<string, unknown>): string {
  const colorTokens =
    defaultTokens && isPlainObject(defaultTokens.color)
      ? defaultTokens.color
      : undefined;
  if (!colorTokens) return '';

  const prefixes = [
    ['bg', 'background-color'],
    ['text', 'color'],
    ['border', 'border-color'],
  ] as const;

  const blocks: string[] = [];
  for (const key of Object.keys(flattenVars(colorTokens))) {
    const name = key.slice(2);
    for (const [prefix, prop] of prefixes) {
      blocks.push(`.${prefix}-${name} {\n  ${prop}: var(--color-${name});\n}`);
    }
  }
  return blocks.join('\n\n');
}

function rulablePlugin(
  tokens: Record<string, unknown>,
  options: RulableOptions = {},
): Plugin {
  const { defaultTheme = 'light', snap } = options;
  const style = createStyle(tokens);
  const defaultTokens = isPlainObject(style[defaultTheme])
    ? style[defaultTheme]
    : Object.values(style).find(isPlainObject);
  const mediaVars = defaultTokens
    ? flattenVars(defaultTokens, [], {}, parseSnap(snap))
    : {};
  const css = [rulable(tokens, options), createColorUtilities(defaultTokens)]
    .filter(Boolean)
    .join('\n\n');

  return {
    name: 'rulable-example',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_ID) return css;
    },
    transform(code, id) {
      if (
        /\.(css|scss|sass|less|styl|stylus|pcss|postcss)($|\?)/.test(id) &&
        code.includes('@media') &&
        code.includes('var(--')
      ) {
        return replaceMediaVars(code, mediaVars);
      }
    },
  };
}

export function createExampleConfig(
  tokens: Record<string, unknown>,
  options: RulableOptions = {},
) {
  return defineConfig({
    server: {
      watch: { usePolling: true, interval: 1000 },
    },
    plugins: [rulablePlugin(tokens, options)],
  });
}
