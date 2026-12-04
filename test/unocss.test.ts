import { createGenerator } from 'unocss';
import { describe, expect, it } from 'vitest';
import { presetHaoVA, resetCSS } from '../src/index';

async function preflight(options: Record<string, unknown> = {}) {
  const uno = await createGenerator({ presets: [presetHaoVA(options)] });

  return (await uno.generate('', { preflights: true })).css;
}

describe('presetHaoVA', () => {
  it('emits resetCSS when no options are provided', async () => {
    const css = await preflight();

    expect(css).toContain(resetCSS());
    expect(css).not.toContain(':root[data-theme=');
  });

  it('resolves options and emits resetCSS + toCSS preflights', async () => {
    const css = await preflight({
      light: {
        color: {
          surface: '#ffffff',
          accent: '$.color.surface',
        },
      },
      dark: {
        color: {
          surface: '#111111',
        },
      },
    });

    expect(css).toContain(resetCSS());
    expect(css).toContain('--color-surface: #ffffff;');
    expect(css).toContain('--color-accent: #ffffff;');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(":root[data-theme='light']");
    expect(css).toContain(":root[data-theme='dark']");
    expect(css).toContain('--color-surface: #111111;');
  });

  it('throws on invalid references in options', () => {
    expect(() =>
      presetHaoVA({
        light: {
          color: {
            accent: '$.color.missing',
          },
        },
      }),
    ).toThrow('Missing reference "light.color.missing"');
  });
});
