import { describe, expect, it } from 'vitest';
import {
  color,
  content,
  inherit,
  resolve,
  surface,
} from '../src/index';

describe('color relationship', () => {
  it('converts a color string to oklch by default or a specified format', () => {
    const result = resolve({
      theme: {
        hexToOklch: color('#2dd4bf'),
        rgbToHex: color('rgb(15 118 110)', 'hex'),
        oklchToRgb: color('oklch(0.628 0.2577 29.2339)', 'rgb'),
        hexToRgba: color('#33669980', 'rgba'),
      },
    });

    expect(result).toEqual({
      theme: {
        hexToOklch: 'oklch(0.7845 0.1325 181.912)',
        rgbToHex: '#0f766e',
        oklchToRgb: 'rgb(255 0 0)',
        hexToRgba: 'rgba(51, 102, 153, 0.502)',
      },
    });
  });

  it('supports $ references for both anchor and format', () => {
    const result = resolve({
      light: {
        format: 'rgb',
        base: '#0f766e',
        accent: color('$.base', '$.format'),
      },
    });

    expect(result).toEqual({
      light: {
        format: 'rgb',
        base: '#0f766e',
        accent: 'rgb(15 118 110)',
      },
    });
  });

  it('converts nested color objects and preserves non-color strings', () => {
    const result = resolve({
      light: {
        brand: '#0f766e',
        palette: color(
          {
            primary: '$.brand',
            surface: '#ffffff',
            rule: 'transparent',
            nested: {
              muted: 'rgb(82 82 91)',
            },
          },
          'oklch',
        ),
      },
      dark: inherit('$light', {}),
    });

    expect(result).toEqual({
      light: {
        brand: '#0f766e',
        palette: {
          primary: 'oklch(0.5109 0.0861 186.3914)',
          surface: 'oklch(1 0 89.8756)',
          rule: 'transparent',
          nested: {
            muted: 'oklch(0.4419 0.0146 285.7864)',
          },
        },
      },
      dark: {
        brand: '#0f766e',
        palette: {
          primary: 'oklch(0.5109 0.0861 186.3914)',
          surface: 'oklch(1 0 89.8756)',
          rule: 'transparent',
          nested: {
            muted: 'oklch(0.4419 0.0146 285.7864)',
          },
        },
      },
    });
  });

  it('falls back to oklch when format is invalid', () => {
    const result = resolve({
      theme: {
        primary: color('#ff0000', 'invalid' as never),
      },
    });

    expect(result).toEqual({
      theme: {
        primary: 'oklch(0.628 0.2577 29.2339)',
      },
    });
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
    });

    expect(result).toEqual({
      defaults: {
        surface: '#ffffff',
        content: '#121212',
      },
      light: {
        surface: 'oklch(1 0 0)',
        content: 'oklch(0.18 0 0)',
      },
      dark: {
        surface: '#121212',
        content: '#ffffff',
      },
    });
  });
});
