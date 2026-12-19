import { describe, expect, it } from 'vitest';
import { toCSS } from '../src/css';
import { resolve } from '../src/resolve';
import { ScalarValue } from '../src/value';
import {
  Color,
  WCAG_CONTRAST,
  color,
  colorMix,
  content,
  contrastColor,
  harmony,
  opacity,
  rotateHue,
  surface,
} from '../src/rules/color';

describe('color rule', () => {
  it('converts a color string to a Color instance with oklch by default or a specified format', () => {
    const result = resolve({
      theme: {
        hexToOklch: color('#2dd4bf'),
        rgbToHex: color('rgb(15 118 110)', 'hex'),
        oklchToRgb: color('oklch(0.628 0.2577 29.2339)', 'rgb'),
        hexToRgba: color('#33669980', 'rgba'),
      },
    }) as Record<string, Record<string, unknown>>;

    expect((result.theme.hexToOklch as ScalarValue).raw).toBeInstanceOf(Color);
    expect(String(result.theme.hexToOklch)).toBe(
      'oklch(0.7845 0.1325 181.912)',
    );
    expect(String(result.theme.rgbToHex)).toBe('#0f766e');
    expect(String(result.theme.oklchToRgb)).toBe('rgb(255 0 0)');
    expect(String(result.theme.hexToRgba)).toBe('rgba(51, 102, 153, 0.502)');
  });

  it('supports $ references for both anchor and format, and preserves non-color strings', () => {
    const result = resolve({
      light: {
        format: 'rgb',
        base: '#0f766e',
        accent: color('$.base', '$.format'),
        rule: color('transparent'),
      },
      dark: {},
    });

    expect(String(result.light.accent)).toBe('rgb(15 118 110)');
    expect(String(result.light.rule)).toBe('transparent');
    expect(String(result.dark.accent)).toBe('rgb(15 118 110)');
    expect(String(result.dark.rule)).toBe('transparent');
  });

  it('falls back to oklch when format is invalid', () => {
    const result = resolve({
      theme: {
        primary: color('#ff0000', 'invalid' as never),
      },
    }) as Record<string, Record<string, unknown>>;

    expect((result.theme.primary as ScalarValue).raw).toBeInstanceOf(Color);
    expect(String(result.theme.primary)).toBe('oklch(0.628 0.2577 29.2339)');
  });

  it('resolves surface and content for light and dark themes', () => {
    const result = resolve({
      defaults: {
        surface: surface(),
        content: content(),
      },
      light: {
        surface: surface('light', 'oklch'),
        content: content('light', 'oklch'),
      },
      dark: {
        surface: surface('dark', 'hex'),
        content: content('dark', 'hex'),
      },
    }) as Record<string, Record<string, unknown>>;

    expect(String(result.defaults.surface)).toBe('#ffffff');
    expect(String(result.defaults.content)).toBe('#121212');
    expect(String(result.light.surface)).toBe('oklch(1 0 0)');
    expect(String(result.light.content)).toBe('oklch(0.18 0 0)');
    expect(String(result.dark.surface)).toBe('#121212');
    expect(String(result.dark.content)).toBe('#ffffff');
  });

  it('resolves colorMix, contrastColor, rotateHue, harmony, and serializes via toCSS', () => {
    const result = resolve({
      light: {
        bg: surface('light'),
        fg: content('light'),
        mixed: colorMix('$.bg', '$.fg', 0.5),
        readable: contrastColor('#999999', '$.bg', WCAG_CONTRAST.AA),
        rotated: rotateHue('#e6226b', 180),
        triad: harmony('#e6226b', 'triadic', ['a', 'b']),
      },
    });

    expect((result.light.mixed as ScalarValue).raw).toBeInstanceOf(Color);
    expect((result.light.readable as ScalarValue).raw).toBeInstanceOf(Color);
    expect((result.light.rotated as ScalarValue).raw).toBeInstanceOf(Color);
    expect((result.light['triad.a'] as ScalarValue).raw).toBeInstanceOf(Color);
    expect((result.light['triad.b'] as ScalarValue).raw).toBeInstanceOf(Color);

    const css = toCSS(result);
    expect(css).toContain('--bg: #ffffff;');
    expect(css).toContain('--fg: #121212;');
    expect(css).toContain(`--mixed: ${result.light.mixed};`);
    expect(css).toContain(`--triad-a: ${result.light['triad.a']};`);
  });

  it('resolves opacity with hex, rgb, rgba, oklch formats and $ references', () => {
    const result = resolve({
      light: {
        base: '#336699',
        alpha: 0.5,
        hex: opacity('$.base', '$.alpha'),
        rgb: opacity('$.base', 0.25, 'rgb'),
        rgba: opacity('$.base', 0.5, 'rgba'),
        oklch: opacity('$.base', 0.4, 'oklch'),
        clamped: opacity('$.base', 2, 'hex'),
        passthrough: opacity('transparent', 0.5),
      },
    }) as { light: Record<string, unknown> };

    expect((result.light.hex as ScalarValue).raw).toBeInstanceOf(Color);
    expect(String(result.light.hex)).toBe('#33669980');
    expect(String(result.light.rgb)).toBe('rgb(51 102 153 / 0.25)');
    expect(String(result.light.rgba)).toBe('rgba(51, 102, 153, 0.5)');
    expect(String(result.light.oklch)).toMatch(/^oklch\(.+ \/ 0\.4\)$/);
    expect(String(result.light.clamped)).toBe('#336699');
    expect(String(result.light.passthrough)).toBe('transparent');
  });
});
