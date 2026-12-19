import { describe, expect, it } from 'vitest';
import { resetCSS, toCSS } from '../src/css';
import { ratio, rulable, shadow } from '../src/index';
import { resolve } from '../src/resolve';

describe('resetCSS', () => {
  it('returns modern CSS reset rules', () => {
    const css = resetCSS();

    expect(css).toContain(
      '*, *::before, *::after {\n  box-sizing: border-box;\n}',
    );
    expect(css).toContain(
      'html {\n  -webkit-text-size-adjust: none;\n  text-size-adjust: none;\n}',
    );
    expect(css).toContain(
      'body {\n  margin: 0;\n  line-height: 1.5;\n  -webkit-font-smoothing: antialiased;\n}',
    );
    expect(css).toContain(
      'img, picture, video, canvas, svg {\n  display: block;\n  max-width: 100%;\n}',
    );
    expect(css).toContain(
      'button, input, select, textarea, optgroup {\n  font: inherit;\n  color: inherit;\n}',
    );
    expect(css).toContain(
      'button, input, select, textarea {\n  border-width: 0;\n  padding: 0;\n}',
    );
    expect(css).toContain(
      'h1, h2, h3, h4, h5, h6, p, blockquote, figure, pre, dl, dd, ul, ol, hr {\n  margin: 0;\n}',
    );
    expect(css).toContain(
      'p, h1, h2, h3, h4, h5, h6 {\n  overflow-wrap: break-word;\n}',
    );
    expect(css).toContain('h1, h2, h3, h4, h5, h6 {\n  text-wrap: balance;\n}');
    expect(css).toContain('p {\n  text-wrap: pretty;\n}');
    expect(css).toContain(
      'a {\n  color: inherit;\n  text-decoration: none;\n}',
    );
    expect(css).toContain('ul, ol {\n  padding: 0;\n  list-style: none;\n}');
    expect(css).toContain('img, video {\n  height: auto;\n}');
    expect(css).toContain(
      'button {\n  background-color: transparent;\n  cursor: pointer;\n}',
    );
    expect(css).toContain('textarea {\n  resize: vertical;\n}');
    expect(css).toContain('table {\n  border-collapse: collapse;\n}');
    expect(css).toContain('[hidden] {\n  display: none !important;\n}');
  });
});

describe('toCSS', () => {
  it('converts resolved theme tokens into CSS custom property blocks', () => {
    const resolved = resolve({
      light: {
        color: {
          surface: '#ffffff',
          accent: '$.color.surface',
        },
        typography: {
          scale: ['1rem', '1.25rem'],
        },
      },
      dark: {
        color: {
          surface: '#111111',
        },
      },
      warm: {
        color: {
          surface: '#fff7ed',
        },
      },
    });

    expect(toCSS(resolved)).toBe(
      [
        ':root {',
        '  --color-surface: #ffffff;',
        '  --color-accent: #ffffff;',
        '  --typography-scale-0: 1rem;',
        '  --typography-scale-1: 1.25rem;',
        '}',
        '',
        '@media (prefers-color-scheme: dark) {',
        '  :root:not([data-theme]) {',
        '    --color-surface: #111111;',
        '    --color-accent: #111111;',
        '  }',
        '}',
        '',
        ":root[data-theme='light'] {",
        '  --color-surface: #ffffff;',
        '  --color-accent: #ffffff;',
        '  --typography-scale-0: 1rem;',
        '  --typography-scale-1: 1.25rem;',
        '}',
        '',
        ":root[data-theme='dark'] {",
        '  --color-surface: #111111;',
        '  --color-accent: #111111;',
        '}',
        '',
        ":root[data-theme='warm'] {",
        '  --color-surface: #fff7ed;',
        '  --color-accent: #fff7ed;',
        '}',
      ].join('\n'),
    );
  });

  it('skips prefers-color-scheme: dark media block when defaultTheme is dark', () => {
    const css = toCSS(
      resolve(
        {
          light: { color: { surface: '#ffffff' } },
          dark: { color: { surface: '#111111' } },
        },
        { defaultTheme: 'dark' },
      ),
      'dark',
    );

    expect(css).not.toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(':root {\n  --color-surface: #111111;\n}');
    expect(css).toContain(":root[data-theme='light']");
    expect(css).toContain(":root[data-theme='dark']");
  });

  it('supports a custom default theme and skips empty or nullish entries', () => {
    expect(
      toCSS(
        resolve(
          {
            empty: {},
            brand: {
              spacing: { base: '4px', ignored: null, missing: undefined },
            },
          },
          { defaultTheme: 'brand' },
        ),
        'brand',
      ),
    ).toBe(
      [
        ':root {',
        '  --spacing-base: 4px;',
        '}',
        '',
        ":root[data-theme='brand'] {",
        '  --spacing-base: 4px;',
        '}',
      ].join('\n'),
    );
  });
});

describe('rulable', () => {
  it('emits resetCSS and resolved theme variables without UnoCSS', () => {
    const css = rulable({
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
    expect(css).toContain(":root[data-theme='dark']");
  });

  it('supports reset: false and custom defaultTheme', () => {
    const css = rulable(
      {
        brand: {
          color: { primary: '#0f766e' },
        },
      },
      { reset: false, defaultTheme: 'brand' },
    );

    expect(css).not.toContain('box-sizing: border-box');
    expect(css).toBe(
      [
        ':root {',
        '  --color-primary: #0f766e;',
        '}',
        '',
        ":root[data-theme='brand'] {",
        '  --color-primary: #0f766e;',
        '}',
      ].join('\n'),
    );
  });

  it('snaps unit values when snap option is set', () => {
    const css = rulable(
      {
        light: {
          shadow: {
            hard: shadow('8px', '#111', {
              angle: 'top-left',
              altitude: 0,
              diffusion: 0,
            }),
          },
          spacing: ratio('0.5rem', 1.3, ['sm', 'md']),
        },
      },
      { reset: false, snap: ['1px', '0.25rem'] },
    );

    expect(css).toContain('--shadow-hard: 6px 6px 0 #111;');
    expect(css).toContain('--spacing-sm: 0.5rem;');
    expect(css).toContain('--spacing-md: 0.75rem;');
  });

  it('supports single-element snap array like ["0.5px"]', () => {
    const css = rulable(
      {
        light: {
          shadow: shadow('8px', '#111', {
            angle: 'top-left',
            altitude: 0,
            diffusion: 0,
          }),
          hairline: '0.5px',
        },
      },
      { reset: false, snap: ['0.5px'] },
    );

    expect(css).toContain('--shadow: 5.5px 5.5px 0 #111;');
    expect(css).toContain('--hairline: 0.5px;');
  });

  it('appends custom css option after theme variables', () => {
    const css = rulable(
      {
        light: {
          color: { surface: '#ffffff', ink: '#111111' },
        },
      },
      {
        reset: false,
        css: '\nbody {\n  background: var(--color-surface);\n  color: var(--color-ink);\n}\n',
      },
    );

    expect(css.endsWith('body {\n  background: var(--color-surface);\n  color: var(--color-ink);\n}')).toBe(true);
    expect(css).toContain("--color-ink: #111111;\n}\n\nbody {");
  });

  it('ignores empty or whitespace-only css option', () => {
    const plain = rulable({ light: { color: { a: '#fff' } } }, { reset: false });
    const withBlank = rulable(
      { light: { color: { a: '#fff' } } },
      { reset: false, css: '   \n  ' },
    );

    expect(withBlank).toBe(plain);
  });

  it('resolves @media var(--...) inside options.css using default theme', () => {
    const css = rulable(
      {
        light: {
          breakpoint: { mobile: '40.3rem', desktop: '64rem' },
          color: { surface: '#ffffff' },
        },
      },
      {
        reset: false,
        snap: ['0.25rem'],
        css: '@media (min-width: var(--breakpoint-mobile)) and (max-width: var(--breakpoint-desktop)) { .box { color: var(--color-surface); } }',
      },
    );

    expect(css).toContain(
      '@media (min-width: 40.25rem) and (max-width: 64rem) { .box { color: var(--color-surface); } }',
    );
  });
});
