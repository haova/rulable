import { describe, expect, it } from 'vitest';
import {
  Dimension,
  List,
  ScalarValue,
  Value,
  colorMix,
  createStyle,
  dimension,
  emit,
  list,
  ratio,
  rulable,
  utility,
} from '../src/index';

describe('Value & Style normalization', () => {
  it('normalizes all Style leaves into Value instances', () => {
    const style = createStyle({
      light: {
        color: { bg: '#ffffff' },
        spacing: { sm: dimension('0.5rem') },
        family: list(['system-ui', 'sans-serif']),
      },
    });

    expect(style.light['color.bg']).toBeInstanceOf(ScalarValue);
    expect(style.light['color.bg']).toBeInstanceOf(Value);
    expect(style.light['spacing.sm']).toBeInstanceOf(Dimension);
    expect(style.light['spacing.sm']).toBeInstanceOf(Value);
    expect(style.light.family).toBeInstanceOf(List);
    expect(style.light.family).toBeInstanceOf(Value);
  });

  it('inherits defaultTheme in resolve so derived rules recompute in child themes', () => {
    const style = createStyle({
      light: {
        color: {
          bg: '#ffffff',
          fg: '#111111',
          muted: colorMix('$.color.bg', '$.color.fg', 0.5),
        },
      },
      dark: {
        color: {
          bg: '#09090b',
          fg: '#f4f4f5',
        },
      },
    });

    expect(style.dark['color.muted'].toString()).not.toBe(
      style.light['color.muted'].toString(),
    );
  });
});

describe('utility() & emit()', () => {
  it('emits both CSS variables and utility classes from utility()', () => {
    const css = rulable(
      {
        light: {
          color: {
            primary: utility('color', '#0f766e'),
          },
          spacing: utility(
            { p: 'padding', px: ['padding-left', 'padding-right'] },
            ratio('0.3rem', 2, ['sm', 'md']),
          ),
        },
      },
      { reset: false, snap: ['0.25rem'] },
    );

    expect(css).toContain('--color-primary: #0f766e;');
    expect(css).toContain('--spacing-sm: 0.25rem;');
    expect(css).toContain('--spacing-md: 0.5rem;');

    expect(css).toContain('.color-primary {\n  color: var(--color-primary);\n}');
    expect(css).toContain('.p-sm {\n  padding: var(--spacing-sm);\n}');
    expect(css).toContain(
      '.px-md {\n  padding-left: var(--spacing-md);\n  padding-right: var(--spacing-md);\n}',
    );
  });

  it('supports utility-only role without emitting CSS variables', () => {
    const style = createStyle({
      light: {
        gap: utility({ gap: 'gap' }, '1rem', 'utility'),
      },
    });

    const css = emit(style, { reset: false });
    expect(css).not.toContain('--gap');
    expect(css).toContain('.gap {\n  gap: 1rem;\n}');
  });
});
