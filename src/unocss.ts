// Adapter for UnoCSS

import { createStyle } from './core';
import {
  flattenVars,
  parseSnap,
  rulable,
  type RulableOptions,
} from './css';
import { isPlainObject } from './utils';

type CodeString = {
  original: string;
  overwrite: (start: number, end: number, content: string) => unknown;
};

function createMediaVarTransformer(mediaVars: Record<string, string>) {
  return {
    name: 'rulable-media-var',
    enforce: 'pre' as const,
    idFilter: (id: string) =>
      /\.(css|scss|sass|less|styl|stylus|pcss|postcss)($|\?)/.test(id) ||
      id.includes('lang.css'),
    codeFilter: (code: string) =>
      code.includes('@media') && code.includes('var(--'),
    transform(code: CodeString) {
      const source = code.original;
      const mediaPattern = /@media\s+([^{]+)\{/g;

      for (const match of source.matchAll(mediaPattern)) {
        const prelude = match[1];
        const replaced = prelude.replace(
          /var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g,
          (full, name: string) => mediaVars[name] ?? full,
        );

        if (replaced !== prelude) {
          const start = match.index + match[0].indexOf(prelude);
          code.overwrite(start, start + prelude.length, replaced);
        }
      }
    },
  };
}

export interface PresetRulableOptions extends RulableOptions {
  mediaVar?: boolean;
  utilities?: boolean;
}

const COLOR_PREFIXES: Record<string, string> = {
  bg: 'background-color',
  text: 'color',
  border: 'border-color',
  outline: 'outline-color',
};

type UtilityRule = [
  RegExp,
  (match: RegExpMatchArray) => Record<string, string> | undefined,
];

type BreakpointVariant = (
  matcher: string,
) => { matcher: string; parent: string } | undefined;

function createBreakpointVariants(
  defaultTokens?: Record<string, unknown>,
): BreakpointVariant[] {
  const breakpointTokens =
    defaultTokens && isPlainObject(defaultTokens.breakpoint)
      ? defaultTokens.breakpoint
      : undefined;
  if (!breakpointTokens) return [];

  const breakpoints = new Map(
    Object.entries(flattenVars(breakpointTokens)).map(([key, value]) => [
      key.slice(2),
      value,
    ]),
  );
  if (breakpoints.size === 0) return [];

  return [
    (matcher: string) => {
      const colon = matcher.indexOf(':');
      if (colon <= 0) return;

      const value = breakpoints.get(matcher.slice(0, colon));
      if (!value) return;

      return {
        matcher: matcher.slice(colon + 1),
        parent: `@media (min-width: ${value})`,
      };
    },
  ];
}

function createUtilityRules(
  defaultTokens?: Record<string, unknown>,
): UtilityRule[] {
  const colorTokens =
    defaultTokens && isPlainObject(defaultTokens.color)
      ? defaultTokens.color
      : undefined;
  const colorNames = new Set(
    colorTokens
      ? Object.keys(flattenVars(colorTokens)).map((key) => key.slice(2))
      : [],
  );

  return [
    [
      /^(bg|text|border|outline)-(.+)$/,
      ([, prefix, name]: RegExpMatchArray) => {
        if (!colorNames.has(name)) return;
        return { [COLOR_PREFIXES[prefix]]: `var(--color-${name})` };
      },
    ],
    [
      /^css-\[(.+)\]$/,
      ([, raw]: RegExpMatchArray) => {
        const declarations: Record<string, string> = {};

        for (const item of raw.replaceAll('_', ' ').split(';')) {
          const trimmed = item.trim();
          if (!trimmed) continue;

          const colon = trimmed.indexOf(':');
          if (colon <= 0) return;

          const prop = trimmed.slice(0, colon).trim();
          const value = trimmed.slice(colon + 1).trim();
          if (!prop || !value) return;

          declarations[prop] = value;
        }

        return Object.keys(declarations).length > 0 ? declarations : undefined;
      },
    ],
  ];
}

export function presetRulable(
  tokens: Record<string, unknown> = {},
  options: PresetRulableOptions = {},
) {
  const {
    reset = true,
    defaultTheme = 'light',
    mediaVar = true,
    utilities = true,
    snap,
  } = options;
  const css = rulable(tokens, { reset, defaultTheme, snap });
  const resolved = createStyle(tokens);
  const defaultTokens = isPlainObject(resolved[defaultTheme])
    ? resolved[defaultTheme]
    : Object.values(resolved).find(isPlainObject);
  const mediaVars = defaultTokens
    ? flattenVars(defaultTokens, [], {}, parseSnap(snap))
    : {};

  return {
    name: 'rulable',
    rules: utilities ? createUtilityRules(defaultTokens) : [],
    variants: utilities ? createBreakpointVariants(defaultTokens) : [],
    preflights: css
      ? [
          {
            getCSS: () => css,
          },
        ]
      : [],
    transformers: mediaVar ? [createMediaVarTransformer(mediaVars)] : [],
  };
}
