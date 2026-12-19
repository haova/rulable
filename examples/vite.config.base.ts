import { type Plugin, defineConfig } from 'vite';
import {
  type RulableOptions,
  type Style,
  createStyle,
  emit,
} from '../src/index';
import { parseSnap, replaceMediaVars, styleToVars } from '../src/css';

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

function rulablePlugin(
  tokens: Record<string, unknown>,
  options: RulableOptions = {},
): Plugin {
  const { defaultTheme = 'light', snap } = options;
  const style = createStyle(tokens, options);
  const defaultStyle = style[defaultTheme] ?? Object.values(style)[0];
  const mediaVars = defaultStyle
    ? styleToVars(defaultStyle, parseSnap(snap))
    : {};
  const css = [emit(style, options), createColorUtilities(defaultStyle)]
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
