import { describe, expect, it } from 'vitest';
import { resolve } from '../src/resolve';
import { colorMix, gradient, inherit } from '../src/rules';

describe('gradient rule', () => {
  it('builds a linear gradient in oklch by default', () => {
    const result = resolve({
      light: { g: gradient(['#111111', '#eeeeee']) },
    }) as Record<string, Record<string, unknown>>;

    expect(result.light.g).toBe('linear-gradient(in oklch, #111111, #eeeeee)');
  });

  it('supports angle, positions (0-1 or CSS), and space', () => {
    const result = resolve({
      light: {
        a: gradient(['#000', ['#f00', 0.6], ['#fff', '90%']], { angle: 135 }),
        b: gradient(['#000', '#fff'], { angle: 'to right', space: 'none' }),
        c: gradient(['#000', '#fff'], { space: 'srgb' }),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(result.light.a).toBe(
      'linear-gradient(135deg in oklch, #000, #f00 60%, #fff 90%)',
    );
    expect(result.light.b).toBe('linear-gradient(to right, #000, #fff)');
    expect(result.light.c).toBe('linear-gradient(in srgb, #000, #fff)');
  });

  it('builds radial and conic gradients', () => {
    const result = resolve({
      light: {
        r: gradient(['#fff', '#000'], {
          type: 'radial',
          shape: 'circle',
          at: '30% 30%',
        }),
        c: gradient(['#fff', '#000', '#fff'], {
          type: 'conic',
          angle: 315,
          at: 'center',
        }),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(result.light.r).toBe(
      'radial-gradient(circle at 30% 30% in oklch, #fff, #000)',
    );
    expect(result.light.c).toBe(
      'conic-gradient(from 315deg at center in oklch, #fff, #000, #fff)',
    );
  });

  it('resolves refs and nested rules inside stops and options, per theme', () => {
    const result = resolve({
      light: {
        color: { bg: '#111111', accent: '#ff0000', fg: '#ffffff' },
        g: gradient(
          [
            ['$.color.bg', 0],
            ['$.color.accent', 0.6],
            [colorMix('$.color.bg', '$.color.fg', 0.5), 1],
          ],
          { type: 'radial', at: '30% 30%' },
        ),
      },
      dark: inherit('$light', {
        color: { bg: '#000000', accent: '#00ff00', fg: '#eeeeee' },
      }),
    }) as Record<string, Record<string, unknown>>;

    expect(result.light.g).toMatch(
      /^radial-gradient\(at 30% 30% in oklch, #111111 0%, #ff0000 60%, #[0-9a-f]{6} 100%\)$/,
    );
  });

  it('rejects fewer than two stops and unknown types', () => {
    expect(() => resolve({ light: { g: gradient(['#000']) } })).toThrow(
      /at least two/,
    );
    expect(() =>
      resolve({
        light: { g: gradient(['#000', '#fff'], { type: 'wavy' as never }) },
      }),
    ).toThrow(/Unknown gradient type/);
  });
});
