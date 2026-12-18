import { describe, expect, it } from 'vitest';
import { rulable } from '../src/css';
import { extractRulableBlocks, parse } from '../src/parse';

describe('extractRulableBlocks', () => {
  it('extracts root, theme, and dot-path blocks', () => {
    const css = `
      body { color: red; }

      @rulable {
        light { color { bg: #fff; } }
      }

      @rulable light {
        spacing: 1rem;
      }

      @rulable light.color {
        fg: #111;
      }
    `;

    expect(extractRulableBlocks(css)).toEqual([
      { path: [], body: 'light { color { bg: #fff; } }' },
      { path: ['light'], body: 'spacing: 1rem;' },
      { path: ['light', 'color'], body: 'fg: #111;' },
    ]);
  });

  it('extracts @rulable blocks inside CSS comments', () => {
    const css = `
      /* @rulable:start */
      /*
      @rulable light {
        // comment with { brace }
        color {
          bg: #ffffff;
        }
      }
      */
      /* @rulable:end */
    `;

    const blocks = extractRulableBlocks(css);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].path).toEqual(['light']);
    expect(blocks[0].body).toContain('bg: #ffffff;');
  });

  it('ignores braces inside strings, comments, and handles unquoted URLs', () => {
    const css = `
      @rulable light {
        note: "hello } \\" { world";
        /* { ignored } */
        // } also ignored
        bg: url(https://example.com/a.svg);
      }
    `;

    const blocks = extractRulableBlocks(css);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].path).toEqual(['light']);
    expect(blocks[0].body).toContain('url(https://example.com/a.svg)');
  });

  it('ignores @rulable inside strings, non-block directives, and throws on unclosed block', () => {
    const css = `
      .a::before { content: "@rulable light { a: 1; }"; }
      @rulable-other { a: 1; }
      @rulable;
    `;
    expect(extractRulableBlocks(css)).toEqual([]);

    expect(() => extractRulableBlocks('@rulable light { a: 1;')).toThrow(
      'Unclosed "{" in @rulable block',
    );
  });
});

describe('parse', () => {
  it('builds a full Config from @rulable blocks and feeds into rulable()', () => {
    const css = `
      @rulable light {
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

      @rulable light.layout {
        measure: 40rem;
      }

      @rulable {
        dark: inherit($light, {
          color: {
            bg: #09090b,
          },
        });
      }
    `;

    const config = parse(css);
    expect(config.light).toBeDefined();
    expect((config.light as Record<string, unknown>).layout).toEqual({
      measure: '40rem',
    });

    const out = rulable(config, { reset: false, snap: ['1px'] });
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
      @rulable light {
        gap: double(4px);
      }
    `;

    const config = parse(css, {
      double: (val: string) => `calc(${val} * 2)`,
    });

    expect(config).toEqual({
      light: { gap: 'calc(4px * 2)' },
    });
  });
});
