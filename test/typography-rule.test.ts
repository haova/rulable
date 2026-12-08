import { describe, expect, it } from 'vitest';
import { rulable, toCSS } from '../src/css';
import { resolve } from '../src/resolve';
import { inherit, leading, ratio, scale, tracking } from '../src/rules';

describe('typography rules', () => {
  it('computes leading inversely from size toward min floor', () => {
    const result = resolve({
      theme: {
        sm: leading('0.75rem'),
        body: leading('1rem'),
        title: leading('2rem'),
        hero: leading('4rem'),
        shorthand: leading('2rem', 1.8),
        pxSize: leading('32px'),
        unitless: leading(2),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(result.theme.sm).toBe(Number((1.05 + 0.55 / 0.75).toFixed(6)));
    expect(result.theme.body).toBe(1.6);
    expect(result.theme.title).toBe(1.325);
    expect(result.theme.hero).toBe(1.1875);
    expect(result.theme.shorthand).toBe(1.425);
    expect(result.theme.pxSize).toBe(1.325);
    expect(result.theme.unitless).toBe(1.325);
  });

  it('raises leading floor proportionally when baseTracking is positive', () => {
    const result = resolve({
      theme: {
        caps: leading('4rem', {
          base: 1.6,
          min: 1.05,
          baseTracking: '0.05em',
        }),
        negative: leading('4rem', {
          base: 1.6,
          min: 1.05,
          baseTracking: '-0.02em',
        }),
        capped: leading('4rem', {
          base: 1.2,
          min: 1.05,
          baseTracking: '0.5em',
        }),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(result.theme.caps).toBe(1.1 + (1.6 - 1.1) * 0.25);
    expect(result.theme.negative).toBe(1.1875);
    expect(result.theme.capped).toBe(1.2);
  });

  it('computes tracking logarithmically relative to baseSize', () => {
    const result = resolve({
      theme: {
        sm: tracking('0.75rem'),
        body: tracking('1rem'),
        title: tracking('2rem'),
        hero: tracking('4rem'),
        shorthand: tracking('2rem', '0.02em'),
        pxSize: tracking('32px'),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(result.theme.sm).toBe(
      `${Number((-0.018 * Math.log(0.75)).toFixed(6))}em`,
    );
    expect(result.theme.body).toBe('0em');
    expect(result.theme.title).toBe(
      `${Number((-0.018 * Math.LN2).toFixed(6))}em`,
    );
    expect(result.theme.hero).toBe(
      `${Number((-0.018 * Math.log(4)).toFixed(6))}em`,
    );
    expect(result.theme.shorthand).toBe(
      `${Number((0.02 - 0.018 * Math.LN2).toFixed(6))}em`,
    );
    expect(result.theme.pxSize).toBe(
      `${Number((-0.018 * Math.LN2).toFixed(6))}em`,
    );
  });

  it('maps over scale/ratio objects and arrays via $ references and inherit', () => {
    const tokens = {
      light: {
        type: {
          size: ratio('1rem', 2, ['body', 'title', 'hero']),
          steps: scale('1rem', 0.5, 3),
          leading: leading('$.type.size', { base: 1.6, min: 1.05 }),
          tracking: tracking('$.type.size', { base: '0em', slope: '0.02em' }),
          arrLeading: leading('$.type.steps'),
        },
      },
      dark: inherit('$light', {
        type: {
          leading: leading('$light.type.size', {
            base: 1.75,
            min: 1.1,
            baseTracking: '0.01em',
          }),
          tracking: tracking('$light.type.size', {
            base: '0.01em',
            slope: '0.02em',
          }),
        },
      }),
    };

    const resolved = resolve(tokens) as Record<
      string,
      Record<string, Record<string, unknown>>
    >;

    expect(resolved.light.type.leading).toEqual({
      body: 1.6,
      title: 1.325,
      hero: 1.1875,
    });
    expect(resolved.light.type.tracking).toEqual({
      body: '0em',
      title: `${Number((-0.02 * Math.LN2).toFixed(6))}em`,
      hero: `${Number((-0.02 * Math.log(4)).toFixed(6))}em`,
    });
    expect(resolved.light.type.arrLeading).toEqual([
      1.6,
      Number((1.05 + 0.55 / 1.5).toFixed(6)),
      1.325,
    ]);

    expect(resolved.dark.type.leading).toEqual({
      body: 1.75,
      title: 1.43,
      hero: 1.27,
    });

    const css = toCSS(resolved);
    expect(css).toContain('--type-leading-body: 1.6;');
    expect(css).toContain('--type-leading-hero: 1.1875;');
    expect(css).toContain('--type-tracking-body: 0em;');

    const fullCss = rulable(tokens, { reset: false });
    expect(fullCss).toContain('--type-leading-body: 1.75;');
  });

  it('throws on invalid sizes or incompatible units', () => {
    expect(() => resolve({ a: leading('0rem') })).toThrow(/positive/i);
    expect(() => resolve({ a: tracking('-1rem') })).toThrow(/positive/i);
    expect(() => resolve({ a: leading('16px', { baseSize: '100%' }) })).toThrow(
      /incompatible/i,
    );
    expect(() =>
      resolve({ a: tracking('2rem', { base: '1px', slope: '0.02em' }) }),
    ).toThrow(/incompatible/i);
    expect(() =>
      resolve({ a: leading('2rem', { baseTracking: '2px' }) }),
    ).toThrow(/em/i);
  });
});
