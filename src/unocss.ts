// Adapter for UnoCSS

import { createStyle } from './core';
import { flattenVars, resetCSS, toCSS } from './css';
import { isPlainObject } from './resolve';

type CodeString = {
  original: string;
  overwrite: (start: number, end: number, content: string) => unknown;
};

function createMediaVarTransformer(mediaVars: Record<string, string>) {
  return {
    name: 'haova-style-media-var',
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

export function presetHaoVA(options: Record<string, unknown> = {}) {
  const resolved = createStyle(options);
  const css = [resetCSS(), toCSS(resolved)].filter(Boolean).join('\n\n');
  const defaultTokens = isPlainObject(resolved.light)
    ? resolved.light
    : Object.values(resolved).find(isPlainObject);
  const mediaVars = defaultTokens ? flattenVars(defaultTokens) : {};

  return {
    name: 'haova-style',
    preflights: [
      {
        getCSS: () => css,
      },
    ],
    transformers: [createMediaVarTransformer(mediaVars)],
  };
}
