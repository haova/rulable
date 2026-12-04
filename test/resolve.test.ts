import { describe, expect, it } from 'vitest';
import { inherit, ratio, scale } from '../src/relationship';
import { collect, resolve } from '../src/resolve';
import type { Relationship } from '../src/types';

function mockRel<T, A extends unknown[]>(
  fn: (...args: A) => T,
  ...args: Relationship<T, A>['args']
): Relationship<T, A> {
  return { args, resolve: fn };
}

describe('collect tree', () => {
  it('collects direct values in declaration order', () => {
    const tree = collect({
      light: {
        color: {
          surface: '#ffffff',
          content: '#222222',
        },
        spacing: {
          base: 4,
          stack: ['a', 'b'],
        },
      },
    });

    expect(tree.map(([path, rel]) => [path, rel.args])).toEqual([
      ['light.color.surface', ['#ffffff']],
      ['light.color.content', ['#222222']],
      ['light.spacing.base', [4]],
      ['light.spacing.stack', [['a', 'b']]],
    ]);
    expect(tree[0][1].resolve('#ffffff')).toBe('#ffffff');
  });

  it('orders same-theme and cross-theme ref targets before dependents without duplicates', () => {
    const tree = collect({
      light: {
        color: {
          accent: '$.color.surface',
          surface: '#ffffff',
        },
      },
      dark: {
        color: {
          primary: '$light.color.surface',
        },
      },
    });

    expect(tree.map(([path, rel]) => [path, rel.args])).toEqual([
      ['light.color.surface', ['#ffffff']],
      ['light.color.accent', ['$.color.surface']],
      ['dark.color.primary', ['$light.color.surface']],
    ]);
  });

  it('orders relationship ref args before the relationship and ignores plain arg values', () => {
    const offset = (anchor: string, delta: number) =>
      mockRel((a: string, d: number) => `${a}:${d}`, anchor, delta);

    const tree = collect({
      light: {
        color: {
          primary: offset('$.color.surface', 0.35),
          surface: '#ffffff',
        },
      },
    });

    expect(tree.map(([path, rel]) => [path, rel.args])).toEqual([
      ['light.color.surface', ['#ffffff']],
      ['light.color.primary', ['$.color.surface', 0.35]],
    ]);
  });

  it('collects children of a relationship before the relationship itself', () => {
    const tree = collect({
      light: {
        color: {
          surface: '#ffffff',
        },
      },
      dark: inherit('$light', {
        color: {
          surface: '#111111',
        },
      }),
    });

    expect(tree.map(([path, rel]) => [path, rel.args])).toEqual([
      ['light.color.surface', ['#ffffff']],
      ['dark.color.surface', ['#111111']],
      ['dark', ['$light']],
    ]);
  });

  it('orders inherit target refs before children even when declared earlier', () => {
    const tree = collect({
      dark: inherit('$light', {
        color: {
          surface: '#111111',
        },
      }),
      light: {
        color: {
          surface: '#ffffff',
        },
      },
    });

    expect(tree.map(([path, rel]) => [path, rel.args])).toEqual([
      ['light.color.surface', ['#ffffff']],
      ['dark.color.surface', ['#111111']],
      ['dark', ['$light']],
    ]);
  });

  it('throws on circular and self references', () => {
    expect(() =>
      collect({
        light: {
          color: {
            a: '$.color.b',
            b: '$.color.a',
          },
        },
      }),
    ).toThrow('Circular reference detected at "light.color.a"');

    expect(() =>
      collect({
        light: {
          color: {
            a: '$.color.a',
          },
        },
      }),
    ).toThrow('Circular reference detected at "light.color.a"');
  });

  it('throws on missing references', () => {
    expect(() =>
      collect({
        light: {
          color: {
            a: '$.color.missing',
          },
        },
      }),
    ).toThrow('Missing reference "light.color.missing"');
  });
});

describe('resolve values', () => {
  it('resolves direct values, refs, and relationships in dependency order', () => {
    const offset = (anchor: string, delta: number) =>
      mockRel((a: string, d: number) => `${a}+${d}`, anchor, delta);

    const output = resolve({
      light: {
        color: {
          accent: '$.color.primary',
          primary: offset('$.color.surface', 0.35),
          surface: '#ffffff',
        },
      },
      dark: {
        color: {
          primary: '$light.color.primary',
        },
      },
    });

    expect(output).toEqual({
      light: {
        color: {
          surface: '#ffffff',
          primary: '#ffffff+0.35',
          accent: '#ffffff+0.35',
        },
      },
      dark: {
        color: {
          primary: '#ffffff+0.35',
        },
      },
    });
  });

  it('resolves relationship with children by deep-merging overrides', () => {
    const output = resolve({
      dark: inherit('$light', {
        color: {
          surface: '#111111',
        },
      }),
      light: {
        color: {
          surface: '#ffffff',
          content: '#222222',
        },
        spacing: {
          base: '0.25rem',
        },
      },
    });

    expect(output).toEqual({
      light: {
        color: {
          surface: '#ffffff',
          content: '#222222',
        },
        spacing: {
          base: '0.25rem',
        },
      },
      dark: {
        color: {
          surface: '#111111',
          content: '#222222',
        },
        spacing: {
          base: '0.25rem',
        },
      },
    });
  });

  it('resolves scale with numeric count and named steps', () => {
    const output = resolve({
      light: {
        base: '0.25rem',
        step: 0.25,
        numeric: scale(10, 5, 3),
        named: scale('$.base', '$.step', ['sm', 'md', 'lg']),
        refSm: '$.named.sm',
        refLg: '$.named.lg',
      },
    });

    expect(output).toEqual({
      light: {
        base: '0.25rem',
        step: 0.25,
        numeric: [10, 15, 20],
        named: {
          sm: '0.25rem',
          md: '0.5rem',
          lg: '0.75rem',
        },
        refSm: '0.25rem',
        refLg: '0.75rem',
      },
    });
  });

  it('resolves ratio with numeric count and named steps', () => {
    const output = resolve({
      light: {
        base: '0.25rem',
        factor: 2,
        numeric: ratio(1, 2, 4),
        named: ratio('$.base', '$.factor', ['tiny', 'small', 'medium']),
        refSmall: '$.named.small',
        refMedium: '$.named.medium',
      },
    });

    expect(output).toEqual({
      light: {
        base: '0.25rem',
        factor: 2,
        numeric: [1, 2, 4, 8],
        named: {
          tiny: '0.25rem',
          small: '0.5rem',
          medium: '1rem',
        },
        refSmall: '0.5rem',
        refMedium: '1rem',
      },
    });
  });
});
