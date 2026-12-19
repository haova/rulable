import { describe, expect, it } from 'vitest';
import { rulable } from '../src/css';
import { extractBlocks, parse } from '../src/parse';

describe('extractBlocks', () => {
  it('extracts @theme and @options blocks', () => {
    const css = `
      body { color: red; }

      @options {
        snap: [1px];
        reset: false;
      }

      @theme light {
        spacing: 1rem;
      }

      @theme light.color {
        fg: #111;
      }
    `;

    expect(extractBlocks(css)).toEqual([
      { kind: 'options', body: 'snap: [1px];\n        reset: false;' },
      { kind: 'theme', path: ['light'], body: 'spacing: 1rem;' },
      { kind: 'theme', path: ['light', 'color'], body: 'fg: #111;' },
    ]);
  });

  it('extracts @theme and @options blocks inside CSS comments', () => {
    const css = `
      /*
      @theme light {
        // comment with { brace }
        color {
          bg: #ffffff;
        }
      }
      */
    `;

    const blocks = extractBlocks(css);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ kind: 'theme', path: ['light'] });
    expect(blocks[0].body).toContain('bg: #ffffff;');
  });

  it('ignores braces inside strings, comments, and handles unquoted URLs', () => {
    const css = `
      @theme light {
        note: "hello } \\" { world";
        /* { ignored } */
        // } also ignored
        bg: url(https://example.com/a.svg);
      }
    `;

    const blocks = extractBlocks(css);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ kind: 'theme', path: ['light'] });
    expect(blocks[0].body).toContain('url(https://example.com/a.svg)');
  });

  it('validates @theme name, @options name, and unclosed blocks', () => {
    const css = `
      .a::before { content: "@theme light { a: 1; }"; }
      @theme-other { a: 1; }
      @theme;
    `;
    expect(extractBlocks(css)).toEqual([]);

    expect(() => extractBlocks('@theme { a: 1; }')).toThrow(
      'Missing theme name in @theme block',
    );
    expect(() => extractBlocks('@options extra { reset: false; }')).toThrow(
      'Unexpected name "extra" in @options block',
    );
    expect(() => extractBlocks('@theme light { a: 1;')).toThrow(
      'Unclosed "{" in block',
    );
  });
});

describe('parse', () => {
  it('builds Config and Options from @theme / @options blocks and feeds into rulable()', () => {
    const css = `
      @options {
        reset: false;
        snap: [1px];
      }

      @theme light {
        color {
          bg: surface(light, hex, #fbfbfa);
          fg: content(light, hex, #fbfbfa);
          muted: contrastColor(colorMix($.color.bg, $.color.fg, 0.5), $.color.bg, WCAG_CONTRAST.AA_LARGE);
        }
        spacing: ratio(0.5rem, 2, [sm, md]);
        type {
          family: [system-ui, sans-serif];
          size: scale(16px, 2, [base, lg]);
          leading: leading($.type.size, { baseSize: $.type.size.base, base: 1.5 });
        }
        motion {
          ease: cubic-bezier(0.22, 1, 0.36, 1);
        }
      }

      @theme light.layout {
        measure: 40rem;
      }

      @theme dark {
        color.bg: #09090b;
      }
    `;

    const { config, options } = parse(css);
    expect(config.light).toBeDefined();
    expect(config.light.layout).toEqual({ measure: '40rem' });
    expect(options).toEqual({ reset: false, snap: ['1px'] });

    const out = rulable(config, options);
    expect(out).toContain('--color-bg: #f8f8f8;');
    expect(out).toContain('--color-fg: #121211;');
    expect(out).toContain('--color-muted: #7a7a7a;');
    expect(out).toContain('--spacing-sm: 0.5rem;');
    expect(out).toContain('--spacing-md: 1rem;');
    expect(out).toContain('--type-family-0: system-ui;');
    expect(out).toContain('--type-family-1: sans-serif;');
    expect(out).toContain('--motion-ease: cubic-bezier(0.22, 1, 0.36, 1);');
    expect(out).toContain('--layout-measure: 40rem;');
    expect(out).toContain(":root[data-theme='dark']");
    expect(out).toContain('--color-bg: #09090b;');
  });

  it('supports custom rules passed to parse()', () => {
    const css = `
      @theme light {
        gap: double(4px);
      }
    `;

    const { config } = parse(css, {
      double: (val: string) => `calc(${val} * 2)`,
    });

    expect(config).toEqual({
      light: { gap: 'calc(4px * 2)' },
    });
  });
});
