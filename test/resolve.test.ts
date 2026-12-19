import { describe, expect, it } from 'vitest';
import { ratio, scale } from '../src/rules';
import { breakdown, resolve, sort } from '../src/resolve';
import type { Container, Rule } from '../src/types';

function mockRule<T, A extends unknown[]>(
  fn: (...args: A) => T,
  ...args: Rule<T, A>['args']
): Rule<T, A> {
  return {
    args,
    resolve: (...resolvedArgs: [...A, Container?]) =>
      fn(...(resolvedArgs as unknown as A)),
  };
}

function withChildren<T, C extends Container>(
  arg: T,
  children: C,
): Rule<unknown, [T], C> {
  return {
    args: [arg],
    children,
    resolve(val, ch) {
      return { base: val, children: ch };
    },
  };
}

describe('breakdown & sort', () => {
  it('breaks down primitives, refs, objects, arrays, rules, nested args, and children', () => {
    const nestedRule = mockRule(
      (v: string) => v,
      mockRule((v: string) => v, 'nested'),
    );
    const objArgRule = mockRule((v: { x: number }) => v, { x: 1 });
    const withObjChildren = withChildren('$base', {
      child: 1,
      sub: mockRule((v: number) => v, 2),
    });
    const withArrChildren = withChildren('$base', [
      'x',
      mockRule((v: string) => v, 'y'),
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
      arr: ['a', mockRule((v: number) => v, 2)],
      nestedRule,
      objArgRule,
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
    expect(byPath.get('$.nestedRule')?.deps).toEqual([
      '$.nestedRule.@args.0',
      '$.nestedRule.@args.0.@args.0',
    ]);
    expect(byPath.get('$.objArgRule')?.deps).toEqual([
      '$.objArgRule.@args.0',
      '$.objArgRule.@args.0.x',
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

  it('throws on circular, missing references, and non-object themes', () => {
    expect(() =>
      resolve({
        theme: {
          a: '$.b',
          b: '$.a',
        },
      }),
    ).toThrow(/Circular reference/);

    expect(() =>
      resolve({
        theme: {
          a: '$.a',
        },
      }),
    ).toThrow(/Circular reference/);

    expect(() =>
      resolve({
        theme: {
          a: mockRule((v: string) => v, '$.b'),
          b: mockRule((v: string) => v, '$.a'),
        },
      }),
    ).toThrow(/Circular reference/);

    expect(() =>
      resolve({
        theme: {
          a: '$missing',
        },
      }),
    ).toThrow(/Missing reference/);

    expect(() =>
      resolve({
        bad: '$a',
      }),
    ).toThrow('Theme "bad" must be an object');
  });
});

describe('resolve values', () => {
  it('resolves direct values, refs, nested args, arrays, and children into flat Theme', () => {
    const offset = (anchor: string, delta: number) =>
      mockRule((a: string, d: number) => `${a}:${d}`, anchor, delta);

    const result = resolve({
      light: {
        ref: '$.obj.surface',
        base: 'BASE',
        primitive: 4,
        obj: {
          surface: '#fff',
          nested: { a: 1 },
        },
        color: {
          accent: '$.color.primary',
          primary: offset('$.color.surface', 0.35),
          surface: '#ffffff',
        },
        arr: ['a', mockRule((v: number) => v * 2, 3)],
        nestedRule: mockRule(
          (v: string) => `${v}!`,
          mockRule((v: string) => v.toUpperCase(), 'nested'),
        ),
        objArgRule: mockRule((v: { x: number }) => v.x + 1, {
          x: mockRule((n: number) => n, 1),
        } as unknown as { x: number }),
        withObjChildren: withChildren('$.base', {
          child: 1,
          sub: mockRule((v: number) => v, 2),
        }),
        withArrChildren: withChildren('$.base', [
          'x',
          mockRule((v: string) => v, 'y'),
        ]),
      },
      dark: {
        color: {
          primary: '$light.color.primary',
        },
      },
    });

    expect(String(result.light.ref)).toBe('#fff');
    expect(String(result.light.base)).toBe('BASE');
    expect(String(result.light.primitive)).toBe('4');
    expect(String(result.light['obj.surface'])).toBe('#fff');
    expect(String(result.light['obj.nested.a'])).toBe('1');
    expect(String(result.light['color.accent'])).toBe('#ffffff:0.35');
    expect(String(result.light['color.primary'])).toBe('#ffffff:0.35');
    expect(String(result.light['color.surface'])).toBe('#ffffff');
    expect(String(result.dark['color.primary'])).toBe('#ffffff:0.35');
    expect(String(result.light['arr.0'])).toBe('a');
    expect(String(result.light['arr.1'])).toBe('6');
    expect(String(result.light.nestedRule)).toBe('NESTED!');
    expect(String(result.light.objArgRule)).toBe('2');
    expect(String(result.light['withObjChildren.base'])).toBe('BASE');
    expect(String(result.light['withObjChildren.children.child'])).toBe('1');
    expect(String(result.light['withObjChildren.children.sub'])).toBe('2');
    expect(String(result.light['withArrChildren.base'])).toBe('BASE');
    expect(String(result.light['withArrChildren.children.0'])).toBe('x');
    expect(String(result.light['withArrChildren.children.1'])).toBe('y');
  });

  it('inherits missing entries from defaultTheme even when declared before target', () => {
    const result = resolve({
      dark: {
        color: {
          surface: '#111111',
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

    expect(String(result.dark['color.surface'])).toBe('#111111');
    expect(String(result.dark['color.content'])).toBe('#222222');
    expect(String(result.dark['spacing.base'])).toBe('4');
    expect(String(result.light['color.surface'])).toBe('#ffffff');
    expect(String(result.light['color.content'])).toBe('#222222');
    expect(String(result.light['spacing.base'])).toBe('4');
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

    expect(String(result.theme.base)).toBe('4px');
    expect(String(result.theme.step)).toBe('4');
    expect(String(result.theme['numeric.0'])).toBe('4px');
    expect(String(result.theme['numeric.1'])).toBe('8px');
    expect(String(result.theme['numeric.2'])).toBe('12px');
    expect(String(result.theme['numeric.3'])).toBe('16px');
    expect(String(result.theme['named.sm'])).toBe('4px');
    expect(String(result.theme['named.md'])).toBe('8px');
    expect(String(result.theme['named.lg'])).toBe('12px');
    expect(String(result.theme.refSm)).toBe('4px');
    expect(String(result.theme.refLg)).toBe('12px');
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

    expect(String(result.theme.base)).toBe('1rem');
    expect(String(result.theme.factor)).toBe('2');
    expect(String(result.theme['numeric.0'])).toBe('1rem');
    expect(String(result.theme['numeric.1'])).toBe('2rem');
    expect(String(result.theme['numeric.2'])).toBe('4rem');
    expect(String(result.theme['numeric.3'])).toBe('8rem');
    expect(String(result.theme['named.tiny'])).toBe('1rem');
    expect(String(result.theme['named.small'])).toBe('2rem');
    expect(String(result.theme['named.medium'])).toBe('4rem');
    expect(String(result.theme.refSmall)).toBe('2rem');
    expect(String(result.theme.refMedium)).toBe('4rem');
  });
});
