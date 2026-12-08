import { describe, expect, it } from 'vitest';
import { toCSS } from '../src/css';
import { resolve } from '../src/resolve';
import { inherit } from '../src/rules/base';
import { List, list } from '../src/rules/list';

describe('list rule', () => {
  it('converts an array to a List instance with comma separator by default or custom separator', () => {
    const result = resolve({
      theme: {
        fonts: list(['Inter', 'system-ui', 'sans-serif']),
        columns: list(['8.5rem', 'minmax(0, 1fr)'], ' '),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(result.theme.fonts).toBeInstanceOf(List);
    expect(String(result.theme.fonts)).toBe('Inter, system-ui, sans-serif');
    expect(result.theme.columns).toBeInstanceOf(List);
    expect(String(result.theme.columns)).toBe('8.5rem minmax(0, 1fr)');
  });

  it('resolves $ references inside the array, for the whole array, and for separator', () => {
    const result = resolve({
      light: {
        primary: 'Inter',
        sep: ', ',
        raw: ['Georgia', 'serif'],
        family: list(['$.primary', 'sans-serif'], '$.sep'),
        inherited: list('$.raw'),
      },
      dark: inherit('$light', {}),
    }) as Record<string, Record<string, unknown>>;

    expect(String(result.light.family)).toBe('Inter, sans-serif');
    expect(String(result.light.inherited)).toBe('Georgia, serif');
    expect(String(result.dark.family)).toBe('Inter, sans-serif');
  });

  it('serializes List via toCSS while keeping plain arrays flattened by index', () => {
    const resolved = resolve({
      light: {
        typography: {
          family: list(['Inter', 'sans-serif']),
          scale: ['1rem', '1.25rem'],
        },
      },
    });

    expect(toCSS(resolved)).toBe(
      [
        ':root {',
        '  --typography-family: Inter, sans-serif;',
        '  --typography-scale-0: 1rem;',
        '  --typography-scale-1: 1.25rem;',
        '}',
        '',
        ":root[data-theme='light'] {",
        '  --typography-family: Inter, sans-serif;',
        '  --typography-scale-0: 1rem;',
        '  --typography-scale-1: 1.25rem;',
        '}',
      ].join('\n'),
    );
  });
});
