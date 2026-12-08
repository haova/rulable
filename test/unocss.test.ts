import MagicString from 'magic-string';
import { createGenerator } from 'unocss';
import { describe, expect, it } from 'vitest';
import { presetRulable, resetCSS } from '../src/index';

async function preflight(options: Record<string, unknown> = {}) {
  const uno = await createGenerator({ presets: [presetRulable(options)] });

  return (await uno.generate('', { preflights: true })).css;
}

describe('presetRulable', () => {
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
      presetRulable({
        light: {
          color: {
            accent: '$.color.missing',
          },
        },
      }),
    ).toThrow('Missing reference "$.light.color.missing"');
  });

  it('replaces var(--...) inside @media preludes while keeping body vars intact', async () => {
    const uno = await createGenerator({
      presets: [
        presetRulable({
          light: {
            breakpoint: {
              mobile: '40rem',
            },
            spacing: {
              medium: '1rem',
            },
          },
        }),
      ],
    });

    const transformer = uno.config.transformers?.find(
      (item) => item.name === 'rulable-media-var',
    );
    expect(transformer).toBeDefined();
    expect(transformer?.idFilter?.('src/app.css')).toBe(true);
    expect(transformer?.idFilter?.('src/app.ts')).toBe(false);

    const input = [
      '@media (min-width: var(--breakpoint-mobile)) {',
      '  .card { padding: var(--spacing-medium); }',
      '}',
    ].join('\n');

    expect(transformer?.codeFilter?.(input, 'src/app.css')).toBe(true);

    const code = new MagicString(input);
    await transformer?.transform(code, 'src/app.css', {} as never);

    expect(code.toString()).toBe(
      [
        '@media (min-width: 40rem) {',
        '  .card { padding: var(--spacing-medium); }',
        '}',
      ].join('\n'),
    );
  });
});
