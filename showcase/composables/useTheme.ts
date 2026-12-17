import { computed, ref } from 'vue';
import * as rulableApi from '../../src/index';
import { resolve } from '../../src/resolve';
import { isPlainObject } from '../../src/utils';
import rawStyle from '../assets/style.css?raw';

const scopeEntries = Object.entries(rulableApi).filter(
  ([key, value]) =>
    /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) && value !== undefined,
);
const scopeKeys = scopeEntries.map(([key]) => key);
const scopeValues = scopeEntries.map(([, value]) => value);

const resolveOnly = (tokens: Record<string, unknown> = {}) => resolve(tokens);
const resolveScopeValues = scopeEntries.map(([key, value]) =>
  key === 'rulable' ? resolveOnly : value,
);

const selectedColor = ref('#2dd4bf');
const theme = ref<'light' | 'dark'>(
  typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light',
);

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light';
}

const code = computed(
  () => `const selectedColor = '${selectedColor.value}';

return rulable({
  light: {
    spacing: ratio('0.25rem', 2, ['tiny', 'small', 'medium', 'large', 'huge']),
    breakpoint: ratio('40rem', 1.25, ['mobile', 'tablet', 'desktop', 'wide']),
    color: {
      primary: contrastColor(selectedColor, '$.color.surface', 0.5),
      surface: surface('light'),
      content: content('light'),
      panel: colorMix('$.color.surface', '$.color.content', 0.05),
      muted: colorMix('$.color.surface', '$.color.content', 0.5),
      border: colorMix('$.color.surface', '$.color.content', 0.14),
    },
    asset: {
      logo: svgText('RULABLE', '$.color.primary'),
    },
  },
  dark: inherit('light', {
    color: {
      primary: contrastColor(selectedColor, '$.color.surface', 0.5),
      surface: surface('dark'),
      content: content('dark'),
      panel: colorMix('$.color.surface', '$.color.content', 0.05),
      muted: colorMix('$.color.surface', '$.color.content', 0.5),
      border: colorMix('$.color.surface', '$.color.content', 0.14),
    },
    asset: {
      logo: svgText('RULABLE', '$.color.primary'),
    },
  }),
})`,
);

let lastValidCss = '';
let lastValidResolved: Record<string, unknown> = {};

function transformStyleMediaVars(cssText: string, resolved: unknown): string {
  const trimmed = cssText.trim();
  if (!trimmed || !isPlainObject(resolved)) return trimmed;

  const defaultTheme = resolved.light;
  if (!isPlainObject(defaultTheme) || !isPlainObject(defaultTheme.breakpoint)) {
    return trimmed;
  }

  const breakpoints = defaultTheme.breakpoint;
  return trimmed.replace(/@media\s*([^{]+)\{/g, (_full, condition: string) => {
    const nextCondition = condition.replace(
      /var\(--breakpoint-([a-zA-Z0-9_-]+)\)/g,
      (varMatch, name: string) => {
        const value = breakpoints[name];
        return typeof value === 'string' || typeof value === 'number'
          ? String(value)
          : varMatch;
      },
    );
    return `@media ${nextCondition}{`;
  });
}

const evaluated = computed(() => {
  const body = code.value.trim();

  try {
    const fn = new Function(...scopeKeys, `"use strict";\n${body}`);
    const nextCss = fn(...scopeValues);
    const nextResolved = fn(...resolveScopeValues);

    if (typeof nextCss === 'string') {
      const styleCss = transformStyleMediaVars(rawStyle, nextResolved);
      lastValidCss = [nextCss, styleCss].filter(Boolean).join('\n\n');
    }

    if (isPlainObject(nextResolved)) {
      lastValidResolved = nextResolved;
    }

    return {
      css: lastValidCss,
      resolved: lastValidResolved,
      error: null as string | null,
    };
  } catch (err) {
    return {
      css: lastValidCss,
      resolved: lastValidResolved,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

const css = computed(() => evaluated.value.css);
const resolved = computed(() => evaluated.value.resolved);
const error = computed(() => evaluated.value.error);

export function useTheme() {
  return {
    theme,
    toggleTheme,
    selectedColor,
    code,
    css,
    resolved,
    error,
  };
}
