import { describe, expect, it } from 'vitest';
import { inherit, ratio, scale } from '../src/relationships';
import { breakdown, resolve, sort } from '../src/resolve';
import type { Container, Relationship } from '../src/types';

function mockRel<T, A extends unknown[]>(
  fn: (...args: A) => T,
  ...args: Relationship<T, A>['args']
): Relationship<T, A> {
  return {
    args,
    resolve: (...resolvedArgs: [...A, Container?]) =>
      fn(...(resolvedArgs as unknown as A)),
  };
}

function withChildren<T, C extends Container>(
  arg: T,
  children: C,
): Relationship<unknown, [T], C> {
  return {
    args: [arg],
    children,
    resolve(val, ch) {
      return { base: val, children: ch };
    },
  };
}

describe('breakdown & sort', () => {
  it('breaks down primitives, refs, objects, arrays, relationships, nested args, and children', () => {
    const nestedRel = mockRel(
      (v: string) => v,
      mockRel((v: string) => v, 'nested'),
    );
    const objArgRel = mockRel((v: { x: number }) => v, { x: 1 });
    const withObjChildren = withChildren('$base', {
      child: 1,
      sub: mockRel((v: number) => v, 2),
    });
    const withArrChildren = withChildren('$base', [
      'x',
      mockRel((v: string) => v, 'y'),
    ]);

    const entries = breakdown('$', {
      primitive: 4,
      light: {
        color: {
          surface: '#fff',
          accent: '$.color.surface',
        },
      },
      dark: {
        color: {
          primary: '$light.color.surface',
        },
      },
      arr: ['a', mockRel((v: number) => v, 2)],
      nestedRel,
      objArgRel,
      withObjChildren,
      withArrChildren,
    });

    const byPath = new Map(entries.map((entry) => [entry.path, entry]));

    expect(byPath.get('$.primitive')?.deps).toEqual([]);
    expect(byPath.get('$.light.color.accent')?.deps).toEqual([
      '$.light.color.surface',
    ]);
    expect(byPath.get('$.dark.color.primary')?.deps).toEqual([
      '$.light.color.surface',
    ]);
    expect(byPath.get('$.nestedRel')?.deps).toEqual([
      '$.nestedRel.@args.0',
      '$.nestedRel.@args.0.@args.0',
    ]);
    expect(byPath.get('$.objArgRel')?.deps).toEqual([
      '$.objArgRel.@args.0',
      '$.objArgRel.@args.0.x',
    ]);
    expect(byPath.get('$.withObjChildren')?.deps).toEqual([
      '$.withObjChildren.@args.0',
      '$.withObjChildren.child',
      '$.withObjChildren.sub',
      '$.withObjChildren.sub.@args.0',
    ]);
    expect(byPath.get('$.withArrChildren')?.deps).toEqual([
      '$.withArrChildren.@args.0',
      '$.withArrChildren.0',
      '$.withArrChildren.1',
      '$.withArrChildren.1.@args.0',
    ]);
  });

  it('sorts dependencies before dependents without duplicates', () => {
    const entries = breakdown('$', {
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

    const sorted = sort(entries).map((entry) => entry.path);

    expect(sorted.indexOf('$.light.color.surface')).toBeLessThan(
      sorted.indexOf('$.light.color.accent'),
    );
    expect(sorted.indexOf('$.light.color.surface')).toBeLessThan(
      sorted.indexOf('$.dark.color.primary'),
    );
    expect(new Set(sorted).size).toBe(sorted.length);
  });

  it('throws on circular and missing references', () => {
    expect(() =>
      resolve({
        a: '$b',
        b: '$a',
      }),
    ).toThrow(/Circular reference/);

    expect(() =>
      resolve({
        a: '$a',
      }),
    ).toThrow(/Circular reference/);

    expect(() =>
      resolve({
        a: mockRel((v: string) => v, '$b'),
        b: mockRel((v: string) => v, '$a'),
      }),
    ).toThrow(/Circular reference/);

    expect(() =>
      resolve({
        a: '$missing',
      }),
    ).toThrow(/Missing reference/);
  });
});

describe('resolve values', () => {
  it('resolves direct values, refs, nested args, arrays, and children', () => {
    const offset = (anchor: string, delta: number) =>
      mockRel((a: string, d: number) => `${a}:${d}`, anchor, delta);

    const result = resolve({
      ref: '$obj.surface',
      base: 'BASE',
      primitive: 4,
      obj: {
        surface: '#fff',
        nested: { a: 1 },
      },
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
      arr: ['a', mockRel((v: number) => v * 2, 3)],
      nestedRel: mockRel(
        (v: string) => `${v}!`,
        mockRel((v: string) => v.toUpperCase(), 'nested'),
      ),
      objArgRel: mockRel((v: { x: number }) => v.x + 1, {
        x: mockRel((n: number) => n, 1),
      } as unknown as { x: number }),
      withObjChildren: withChildren('$base', {
        child: 1,
        sub: mockRel((v: number) => v, 2),
      }),
      withArrChildren: withChildren('$base', [
        'x',
        mockRel((v: string) => v, 'y'),
      ]),
    });

    expect(result).toEqual({
      ref: '#fff',
      base: 'BASE',
      primitive: 4,
      obj: {
        surface: '#fff',
        nested: { a: 1 },
      },
      light: {
        color: {
          accent: '#ffffff:0.35',
          primary: '#ffffff:0.35',
          surface: '#ffffff',
        },
      },
      dark: {
        color: {
          primary: '#ffffff:0.35',
        },
      },
      arr: ['a', 6],
      nestedRel: 'NESTED!',
      objArgRel: 2,
      withObjChildren: {
        base: 'BASE',
        children: { child: 1, sub: 2 },
      },
      withArrChildren: {
        base: 'BASE',
        children: ['x', 'y'],
      },
    });
  });

  it('resolves inherit by deep-merging overrides even when declared before target', () => {
    const result = resolve({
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
          base: 4,
        },
      },
    });

    expect(result).toEqual({
      dark: {
        color: {
          surface: '#111111',
          content: '#222222',
        },
        spacing: {
          base: 4,
        },
      },
      light: {
        color: {
          surface: '#ffffff',
          content: '#222222',
        },
        spacing: {
          base: 4,
        },
      },
    });
  });

  it('resolves scale with numeric count and named steps', () => {
    const result = resolve({
      theme: {
        base: '4px',
        step: 4,
        numeric: scale('$.base', '$.step', 4),
        named: scale('$.base', '$.step', ['sm', 'md', 'lg']),
        refSm: '$.named.sm',
        refLg: '$.named.lg',
      },
    });

    expect(result).toEqual({
      theme: {
        base: '4px',
        step: 4,
        numeric: ['4px', '8px', '12px', '16px'],
        named: { sm: '4px', md: '8px', lg: '12px' },
        refSm: '4px',
        refLg: '12px',
      },
    });
  });

  it('resolves ratio with numeric count and named steps', () => {
    const result = resolve({
      theme: {
        base: '1rem',
        factor: 2,
        numeric: ratio('$.base', '$.factor', 4),
        named: ratio('$.base', '$.factor', ['tiny', 'small', 'medium']),
        refSmall: '$.named.small',
        refMedium: '$.named.medium',
      },
    });

    expect(result).toEqual({
      theme: {
        base: '1rem',
        factor: 2,
        numeric: ['1rem', '2rem', '4rem', '8rem'],
        named: { tiny: '1rem', small: '2rem', medium: '4rem' },
        refSmall: '2rem',
        refMedium: '4rem',
      },
    });
  });
});
