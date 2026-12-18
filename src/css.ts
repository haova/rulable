import { createStyle } from './core';
import { Dimension } from './rules/dimension';
import { isArray, isPlainObject } from './utils';
import {
  type SnapSteps,
  type UtilityProps,
  Value,
  applySnapToString,
} from './value';

export type { SnapSteps };

export function parseSnap(snap?: readonly string[]): SnapSteps {
  const steps = new Map<string, number>();
  if (!snap) return steps;

  for (const item of snap) {
    const dim = Dimension.from(item);
    if (!dim.unit || dim.value <= 0) {
      throw new Error(`Invalid snap step: "${item}"`);
    }
    steps.set(dim.unit.toLowerCase(), dim.value);
  }

  return steps;
}

export function flattenVars(
  source: Record<string, unknown> | unknown[],
  prefix: string[] = [],
  out: Record<string, string> = {},
  snapSteps: SnapSteps = new Map(),
): Record<string, string> {
  for (const [key, value] of Object.entries(source)) {
    const next = [...prefix, key];

    if (value instanceof Value) {
      if (value.role !== 'utility') {
        out[`--${next.join('-')}`] = value.format(snapSteps);
      }
    } else if (isPlainObject(value) || isArray(value)) {
      flattenVars(value, next, out, snapSteps);
    } else if (value !== undefined && value !== null) {
      out[`--${next.join('-')}`] = applySnapToString(String(value), snapSteps);
    }
  }

  return out;
}

function formatVars(vars: Record<string, string>, indent = '  '): string {
  return Object.entries(vars)
    .map(([name, value]) => `${indent}${name}: ${value};`)
    .join('\n');
}

export function resetCSS(): string {
  return [
    '*, *::before, *::after {\n  box-sizing: border-box;\n}',
    'html {\n  -webkit-text-size-adjust: none;\n  text-size-adjust: none;\n}',
    'h1, h2, h3, h4, h5, h6, p, blockquote, figure, pre, dl, dd, ul, ol, hr {\n  margin: 0;\n}',
    'ul, ol {\n  padding: 0;\n  list-style: none;\n}',
    'body {\n  margin: 0;\n  line-height: 1.5;\n  -webkit-font-smoothing: antialiased;\n}',
    'img, picture, video, canvas, svg {\n  display: block;\n  max-width: 100%;\n}',
    'img, video {\n  height: auto;\n}',
    'button, input, select, textarea, optgroup {\n  font: inherit;\n  color: inherit;\n}',
    'button, input, select, textarea {\n  border-width: 0;\n  padding: 0;\n}',
    'button {\n  background-color: transparent;\n  cursor: pointer;\n}',
    'textarea {\n  resize: vertical;\n}',
    'table {\n  border-collapse: collapse;\n}',
    'hr {\n  height: 0;\n  border-width: 0;\n}',
    'p, h1, h2, h3, h4, h5, h6 {\n  overflow-wrap: break-word;\n}',
    'h1, h2, h3, h4, h5, h6 {\n  text-wrap: balance;\n}',
    'p {\n  text-wrap: pretty;\n}',
    'a {\n  color: inherit;\n  text-decoration: none;\n}',
    '[hidden] {\n  display: none !important;\n}',
  ].join('\n\n');
}

export function toCSS(
  resolved: Record<string, unknown>,
  defaultTheme = 'light',
  snap?: readonly string[],
): string {
  const snapSteps = parseSnap(snap);
  const themeVars: [string, Record<string, string>][] = [];

  for (const [theme, tokens] of Object.entries(resolved)) {
    if (!isPlainObject(tokens)) continue;
    const vars = flattenVars(tokens, [], {}, snapSteps);
    if (Object.keys(vars).length > 0) {
      themeVars.push([theme, vars]);
    }
  }

  const blocks: string[] = [];
  const defaultEntry = themeVars.find(([theme]) => theme === defaultTheme);
  const darkEntry =
    defaultTheme === 'dark'
      ? undefined
      : themeVars.find(([theme]) => theme === 'dark');

  if (defaultEntry) {
    blocks.push(`:root {\n${formatVars(defaultEntry[1])}\n}`);
  }

  if (darkEntry) {
    blocks.push(
      `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n${formatVars(darkEntry[1], '    ')}\n  }\n}`,
    );
  }

  for (const [theme, vars] of themeVars) {
    blocks.push(`:root[data-theme='${theme}'] {\n${formatVars(vars)}\n}`);
  }

  return blocks.join('\n\n');
}

export interface RulableOptions {
  reset?: boolean;
  defaultTheme?: string;
  snap?: readonly string[];
  css?: string;
}

export function replaceMediaVars(
  source: string,
  mediaVars: Record<string, string>,
  onReplace?: (start: number, end: number, value: string) => void,
): string {
  if (!source.includes('@media') || !source.includes('var(--')) {
    return source;
  }

  let out = '';
  let cursor = 0;

  for (const match of source.matchAll(/@media\s+([^{]+)\{/g)) {
    const prelude = match[1];
    const replaced = prelude.replace(
      /var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g,
      (full, name: string) => mediaVars[name] ?? full,
    );

    if (replaced !== prelude) {
      const start = match.index + match[0].indexOf(prelude);
      const end = start + prelude.length;
      if (onReplace) {
        onReplace(start, end, replaced);
      } else {
        out += source.slice(cursor, start) + replaced;
        cursor = end;
      }
    }
  }

  return onReplace ? source : out + source.slice(cursor);
}

function formatUtilityBlock(
  className: string,
  props: UtilityProps,
  cssVal: string,
): string {
  const list = Array.isArray(props) ? props : [props];
  const decls = list.map((prop) => `  ${prop}: ${cssVal};`).join('\n');
  return `.${className} {\n${decls}\n}`;
}

export function toUtilities(
  source: Record<string, unknown> | unknown[],
  snapSteps: SnapSteps = new Map(),
  prefix: string[] = [],
  blocks: string[] = [],
): string[] {
  for (const [key, value] of Object.entries(source)) {
    const next = [...prefix, key];

    if (value instanceof Value) {
      if (!value.utility || value.role === 'token') continue;

      const cssVal =
        value.role === 'utility'
          ? value.format(snapSteps)
          : `var(--${next.join('-')})`;

      if (typeof value.utility === 'string' || Array.isArray(value.utility)) {
        blocks.push(
          formatUtilityBlock(next.join('-'), value.utility, cssVal),
        );
      } else {
        const suffix = next.length > 1 ? next.slice(1).join('-') : '';
        for (const [classPrefix, props] of Object.entries(value.utility)) {
          const className = suffix ? `${classPrefix}-${suffix}` : classPrefix;
          blocks.push(formatUtilityBlock(className, props, cssVal));
        }
      }
    } else if (isPlainObject(value) || isArray(value)) {
      toUtilities(value, snapSteps, next, blocks);
    }
  }

  return blocks;
}

export function formatCSS(
  resolved: Record<string, unknown>,
  options: RulableOptions = {},
): string {
  const { reset = true, defaultTheme = 'light', snap, css } = options;
  const snapSteps = parseSnap(snap);
  const defaultTokens = isPlainObject(resolved[defaultTheme])
    ? resolved[defaultTheme]
    : Object.values(resolved).find(isPlainObject);
  const trimmedCss = css?.trim() ?? '';
  let extraCss = trimmedCss;

  if (trimmedCss) {
    const mediaVars = defaultTokens
      ? flattenVars(defaultTokens, [], {}, snapSteps)
      : {};
    extraCss = replaceMediaVars(trimmedCss, mediaVars);
  }

  const utilities = defaultTokens
    ? toUtilities(defaultTokens, snapSteps).join('\n\n')
    : '';

  return [
    reset ? resetCSS() : '',
    toCSS(resolved, defaultTheme, snap),
    utilities,
    extraCss,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export const emit = formatCSS;

export function rulable(
  tokens: Record<string, unknown> = {},
  options: RulableOptions = {},
): string {
  return formatCSS(createStyle(tokens), options);
}
