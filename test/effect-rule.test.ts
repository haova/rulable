import { describe, expect, it } from 'vitest';
import { toCSS } from '../src/css';
import { resolve } from '../src/resolve';
import { opacity, shadow } from '../src/rules';

describe('shadow rule', () => {
  it('computes box-shadow using default light (angle 105, altitude 45, diffusion 0.5)', () => {
    const result = resolve({
      light: {
        elevation: shadow('10px'),
      },
    }) as Record<string, Record<string, unknown>>;

    const offset = 10 * Math.cos((45 * Math.PI) / 180);
    const expectedX = Number(
      (-offset * Math.cos((105 * Math.PI) / 180)).toFixed(4),
    );
    const expectedY = Number(
      (offset * Math.sin((105 * Math.PI) / 180)).toFixed(4),
    );

    expect(String(result.light.elevation)).toBe(
      `${expectedX}px ${expectedY}px 5px rgb(0 0 0 / 0.16)`,
    );
  });

  it('supports presets, tuples, numeric angle, and hard shadow (diffusion 0)', () => {
    const result = resolve({
      theme: {
        top: shadow('8px', '#000', { angle: 'top', altitude: 0, diffusion: 0 }),
        brutal: shadow('4px', '#111', {
          angle: 'top-left',
          altitude: 0,
          diffusion: 0,
        }),
        glow: shadow('12px', '#0ff', 'center'),
        tuple: shadow('10px', '#000', [180, 0]),
        angleOnly: shadow('10px', '#000', 90),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(String(result.theme.top)).toBe('0 8px 0 #000');

    const d = Number((4 * Math.SQRT1_2).toFixed(4));
    expect(String(result.theme.brutal)).toBe(`${d}px ${d}px 0 #111`);

    expect(String(result.theme.glow)).toBe('0 0 6px #0ff');
    expect(String(result.theme.tuple)).toBe('10px 0 5px #000');

    const y = Number((10 * Math.cos((45 * Math.PI) / 180)).toFixed(4));
    expect(String(result.theme.angleOnly)).toBe(`0 ${y}px 5px #000`);
  });

  it('supports rem units, numeric elevation, inset, and spread', () => {
    const result = resolve({
      theme: {
        rem: shadow('1rem', '#000', {
          angle: 'top',
          altitude: 0,
          diffusion: 0.5,
        }),
        numeric: shadow(10, '#000', {
          angle: 'top',
          altitude: 0,
          diffusion: 0,
        }),
        pressed: shadow(
          '4px',
          '#000',
          { angle: 'top', altitude: 0, diffusion: 0.25 },
          { inset: true, spread: -1 },
        ),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(String(result.theme.rem)).toBe('0 1rem 0.5rem #000');
    expect(String(result.theme.numeric)).toBe('0 10px 0 #000');
    expect(String(result.theme.pressed)).toBe('inset 0 4px 1px -1px #000');
  });

  it('throws on percentage elevation', () => {
    expect(() =>
      resolve({
        theme: {
          bad: shadow('10%'),
        },
      }),
    ).toThrow(/percentage/i);
  });

  it('resolves $ references for color, light, and nested rules, and serializes via toCSS', () => {
    const resolved = resolve({
      light: {
        color: {
          ink: '#111111',
        },
        lightSource: {
          angle: 'top',
          altitude: 0,
          diffusion: 0.5,
        },
        shadow: {
          md: shadow('8px', opacity('$.color.ink', 0.2), '$light.lightSource'),
        },
      },
      dark: {
        color: {
          ink: '#ffffff',
        },
        shadow: {
          md: shadow('8px', opacity('$.color.ink', 0.2), '$light.lightSource'),
        },
      },
    });

    expect(String(resolved.light['shadow.md'])).toBe('0 8px 4px #11111133');
    expect(String(resolved.dark['shadow.md'])).toBe('0 8px 4px #ffffff33');

    const css = toCSS(resolved);
    expect(css).toContain('--shadow-md: 0 8px 4px #11111133;');
    expect(css).toContain('--shadow-md: 0 8px 4px #ffffff33;');
  });
});
