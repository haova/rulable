import MagicString from 'magic-string';
import { createGenerator } from 'unocss';
import { describe, expect, it } from 'vitest';
import { resetCSS } from '../src/css';
import { presetRulable, type PresetRulableOptions } from '../src/index';

async function preflight(
  tokens: Record<string, unknown> = {},
  options?: PresetRulableOptions,
) {
  const uno = await createGenerator({
    presets: [presetRulable(tokens, options)],
  });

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

  it('supports disabling resetCSS via options.reset', async () => {
    const css = await preflight(
      {
        light: {
          color: {
            surface: '#ffffff',
          },
        },
      },
      { reset: false },
    );

    expect(css).not.toContain(resetCSS());
    expect(css).toContain('--color-surface: #ffffff;');
  });

  it('supports custom defaultTheme for :root and @media var resolution', async () => {
    const uno = await createGenerator({
      presets: [
        presetRulable(
          {
            light: {
              breakpoint: { mobile: '40rem' },
            },
            brand: {
              breakpoint: { mobile: '48rem' },
            },
          },
          { defaultTheme: 'brand', reset: false },
        ),
      ],
    });

    const css = (await uno.generate('', { preflights: true })).css;
    expect(css).toContain(':root {\n  --breakpoint-mobile: 48rem;\n}');

    const transformer = uno.config.transformers?.find(
      (item) => item.name === 'rulable-media-var',
    );
    const code = new MagicString(
      '@media (min-width: var(--breakpoint-mobile)) {\n}',
    );
    await transformer?.transform(code, 'src/app.css', {} as never);
    expect(code.toString()).toBe('@media (min-width: 48rem) {\n}');
  });

  it('supports disabling mediaVar transformer via options.mediaVar', async () => {
    const uno = await createGenerator({
      presets: [
        presetRulable(
          {
            light: {
              breakpoint: { mobile: '40rem' },
            },
          },
          { mediaVar: false },
        ),
      ],
    });

    const transformer = uno.config.transformers?.find(
      (item) => item.name === 'rulable-media-var',
    );
    expect(transformer).toBeUndefined();
  });

  it('generates color utilities and css-[...] utilities by default', async () => {
    const uno = await createGenerator({
      presets: [
        presetRulable(
          {
            light: {
              color: {
                surface: '#ffffff',
                brand: { 500: '#0f766e' },
              },
            },
          },
          { reset: false },
        ),
      ],
    });

    const { css } = await uno.generate(
      'bg-surface text-brand-500 border-surface outline-brand-500 bg-missing css-[display:flex] css-[padding:1rem_2rem] css-[gap:var(--spacing-md)]',
      { preflights: false },
    );

    expect(css).toContain(
      '.bg-surface{background-color:var(--color-surface);}',
    );
    expect(css).toContain('.text-brand-500{color:var(--color-brand-500);}');
    expect(css).toContain(
      '.border-surface{border-color:var(--color-surface);}',
    );
    expect(css).toContain(
      '.outline-brand-500{outline-color:var(--color-brand-500);}',
    );
    expect(css).not.toContain('bg-missing');
    expect(css).toContain('.css-\\[display\\:flex\\]{display:flex;}');
    expect(css).toContain('.css-\\[padding\\:1rem_2rem\\]{padding:1rem 2rem;}');
    expect(css).toContain(
      '.css-\\[gap\\:var\\(--spacing-md\\)\\]{gap:var(--spacing-md);}',
    );
  });

  it('supports <breakpoint>:... variants for utilities', async () => {
    const uno = await createGenerator({
      presets: [
        presetRulable(
          {
            light: {
              color: {
                surface: '#ffffff',
              },
              breakpoint: {
                mobile: '40rem',
              },
            },
          },
          { reset: false },
        ),
      ],
    });

    const { css } = await uno.generate(
      'mobile:bg-surface mobile:css-[display:flex]',
      { preflights: false },
    );

    expect(css).toContain('@media (min-width: 40rem)');
    expect(css).toContain(
      '.mobile\\:bg-surface{background-color:var(--color-surface);}',
    );
    expect(css).toContain('.mobile\\:css-\\[display\\:flex\\]{display:flex;}');
  });

  it('disables utility generation when options.utilities is false', async () => {
    const uno = await createGenerator({
      presets: [
        presetRulable(
          {
            light: {
              color: {
                surface: '#ffffff',
              },
              breakpoint: {
                mobile: '40rem',
              },
            },
          },
          { reset: false, utilities: false },
        ),
      ],
    });

    const { css } = await uno.generate(
      'bg-surface mobile:bg-surface css-[display:flex]',
      { preflights: false },
    );

    expect(css).toBe('');
  });
});
