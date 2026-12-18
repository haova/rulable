import { describe, expect, it } from 'vitest';
import { compose } from '../src/compose';
import { resolve } from '../src/resolve';
import {
  colorMix,
  inherit,
  leading,
  scale,
} from '../src/rules';

describe('compose', () => {
  it('inherits Rule ASTs so derived rules recompute in child themes', () => {
    const config = {
      light: {
        color: {
          bg: '#ffffff',
          fg: '#111111',
          muted: colorMix('$.color.bg', '$.color.fg', 0.5),
        },
        type: {
          size: scale('16px', 2, ['base', 'lg']),
          leading: leading('$.type.size', {
            baseSize: '$.type.size.base',
            base: 1.5,
          }),
        },
      },
      dark: inherit('$light', {
        color: {
          bg: '#09090b',
          fg: '#f4f4f5',
        },
      }),
    };

    const composed = compose(config);
    const result = resolve(composed) as {
      light: { color: { muted: string }; type: { leading: { base: number } } };
      dark: { color: { muted: string }; type: { leading: { base: number } } };
    };

    expect(result.dark.color.muted).not.toBe(result.light.color.muted);
    expect(result.dark.type.leading.base).toBe(1.5);
  });

  it('supports chained, partial-path, relative, and literal-object inherit', () => {
    const composed = compose({
      light: {
        color: { bg: '#fff', fg: '#000' },
        spacing: { sm: '4px', md: '8px' },
      },
      dark: inherit('$light', {
        color: { bg: '#111' },
      }),
      dim: {
        color: inherit('$dark.color', { fg: '#ccc' }),
        panel: inherit('$.color', { border: '#333' }),
        box: inherit({ pad: '4px' }, { gap: '8px' }),
      },
    });

    expect(composed.dim).toEqual({
      color: { bg: '#111', fg: '#ccc' },
      panel: { bg: '#111', fg: '#ccc', border: '#333' },
      box: { pad: '4px', gap: '8px' },
    });
  });

  it('throws on circular or missing inherit targets', () => {
    expect(() =>
      compose({
        a: inherit('$b'),
        b: inherit('$a'),
      }),
    ).toThrow('Circular inherit detected');

    expect(() =>
      compose({
        dark: inherit('$missing'),
      }),
    ).toThrow('Missing inherit target "$.missing"');
  });
});
