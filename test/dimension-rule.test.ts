import { describe, expect, it } from 'vitest';
import { toCSS } from '../src/css';
import { resolve } from '../src/resolve';
import { Dimension, dimension, inherit, scale, shadow } from '../src/rules';

describe('dimension rule', () => {
  it('parses numbers and strings into Dimension instances', () => {
    const result = resolve({
      theme: {
        px: dimension(16, 'px'),
        rem: dimension('1.25rem'),
        snapped: dimension('2.8284px', { snap: 0.5 }),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(result.theme.px).toBeInstanceOf(Dimension);
    expect(String(result.theme.px)).toBe('16px');
    expect(String(result.theme.rem)).toBe('1.25rem');
    expect(String(result.theme.snapped)).toBe('3px');
  });

  it('resolves $ references and composes with scale, shadow, and toCSS', () => {
    const resolved = resolve({
      light: {
        base: 8,
        unit: 'px',
        size: dimension('$.base', '$.unit'),
        steps: scale('$.size', 4, ['sm', 'md']),
        elevation: shadow('$.size', '#111', {
          angle: 'top',
          altitude: 0,
          diffusion: 0.5,
        }),
      },
      dark: inherit('$light', {}),
    }) as Record<string, Record<string, unknown>>;

    expect(String(resolved.light.size)).toBe('8px');
    expect(resolved.light.steps).toEqual({ sm: '8px', md: '12px' });
    expect(resolved.light.elevation).toBe('0 8px 4px #111');
    expect(String(resolved.dark.size)).toBe('8px');

    const css = toCSS(resolved);
    expect(css).toContain('--size: 8px;');
    expect(css).toContain('--steps-md: 12px;');
    expect(css).toContain('--elevation: 0 8px 4px #111;');
  });
});
