import { describe, expect, it } from 'vitest';
import { resolve } from '../src/resolve';
import { svg, svgText } from '../src/rules/svg';

describe('svg', () => {
  it('converts SVG markup string to CSS url() data URI and adds xmlns when missing', () => {
    const out = svg(
      '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
    ).resolve('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>');
    expect(out.startsWith('url("data:image/svg+xml,')).toBe(true);
    expect(out).toContain('xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22');
    expect(out).toContain('circle');
  });

  it('preserves existing xmlns in SVG markup', () => {
    const markup =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>';
    const out = svg(markup).resolve(markup);
    expect(out).toBe(`url("data:image/svg+xml,${encodeURIComponent(markup)}")`);
  });
});

describe('svgText', () => {
  it('generates an encoded SVG data URI', () => {
    const out = svgText('VA', '#0f766e', 42).resolve(
      'VA',
      '#0f766e',
      42,
      undefined,
    );
    expect(out.startsWith('url("data:image/svg+xml,')).toBe(true);
    expect(out).toContain('%230f766e');
    expect(out).toContain('viewBox%3D%220%200%20');
  });

  it('is deterministic for the same seed and varies across seeds', () => {
    const a1 = svgText('VA', '#000', 7).resolve('VA', '#000', 7, undefined);
    const a2 = svgText('VA', '#000', 7).resolve('VA', '#000', 7, undefined);
    const b = svgText('VA', '#000', 8).resolve('VA', '#000', 8, undefined);
    expect(a1).toBe(a2);
    expect(a1).not.toBe(b);
  });

  it('resolves $ color references in a theme', () => {
    const resolved = resolve({
      light: {
        color: { primary: '#0f766e', surface: '#ffffff' },
        asset: {
          logo: svgText('VA', '$.color.primary', 42, '$.color.surface'),
        },
      },
    });
    const logo = (resolved as { light: { asset: { logo: string } } }).light
      .asset.logo;
    expect(logo).toContain('%230f766e');
    expect(logo).toContain('%23ffffff');
  });

  it('supports lowercase alphabet skeletons distinct from uppercase', () => {
    const lower = svgText('va', '#0f766e', 42).resolve(
      'va',
      '#0f766e',
      42,
      undefined,
    );
    const upper = svgText('VA', '#0f766e', 42).resolve(
      'VA',
      '#0f766e',
      42,
      undefined,
    );
    expect(lower).toContain('M');
    expect(lower).not.toBe(upper);
  });

  it('uses DEFAULT_PARAMS when seed/params are omitted', () => {
    const omitted = svgText('VA', '#0f766e').resolve(
      'VA',
      '#0f766e',
      {},
      undefined,
    );
    const empty = svgText('VA', '#0f766e', {}).resolve(
      'VA',
      '#0f766e',
      {},
      undefined,
    );
    expect(omitted).toBe(empty);
  });

  it('applies deterministic positional jitter when jitter > 0', () => {
    const base = svgText('RUL', '#0f766e', {}).resolve(
      'RUL',
      '#0f766e',
      {},
      undefined,
    );
    const j1 = svgText('RUL', '#0f766e', { jitter: 0.5 }).resolve(
      'RUL',
      '#0f766e',
      { jitter: 0.5 },
      undefined,
    );
    const j2 = svgText('RUL', '#0f766e', { jitter: 0.5 }).resolve(
      'RUL',
      '#0f766e',
      { jitter: 0.5 },
      undefined,
    );
    expect(j1).toBe(j2);
    expect(j1).not.toBe(base);
  });

  it('supports angular stroke-linecap and stroke-linejoin options', () => {
    const out = svgText('VA', '#0f766e', {
      cap: 'butt',
      join: 'miter',
    }).resolve('VA', '#0f766e', { cap: 'butt', join: 'miter' }, undefined);
    expect(out).toContain('stroke-linecap%3D%22butt%22');
    expect(out).toContain('stroke-linejoin%3D%22miter%22');
  });

  it('applies letterSpacing between characters without trailing space', () => {
    const base = svgText('VA', '#0f766e', {}).resolve(
      'VA',
      '#0f766e',
      {},
      undefined,
    );
    const spaced = svgText('VA', '#0f766e', { letterSpacing: 3 }).resolve(
      'VA',
      '#0f766e',
      { letterSpacing: 3 },
      undefined,
    );
    expect(base).toContain('viewBox%3D%22-0.03%200%2010.86%2010%22');
    expect(spaced).toContain('viewBox%3D%22-0.03%200%2013.86%2010%22');
  });

  it('expands horizontal viewBox bounds for skew while keeping fixed height 10', () => {
    const skewedLeft = svgText('VA', '#0f766e', {
      skew: -1.5,
      jitter: 1.5,
    }).resolve('VA', '#0f766e', { skew: -1.5, jitter: 1.5 }, undefined);
    const vbMatch = decodeURIComponent(skewedLeft).match(/viewBox="([^"]+)"/);
    expect(vbMatch).not.toBeNull();
    const [minX, minY, , vbHeight] = vbMatch![1].split(' ').map(Number);
    expect(minX).toBeLessThan(0);
    expect(minY).toBe(0);
    expect(vbHeight).toBe(10);
  });

  it('supports extracted geometric and punctuation symbols', () => {
    const out = svgText('○□△◇→+-*&', '#0f766e', {}).resolve(
      '○□△◇→+-*&',
      '#0f766e',
      {},
      undefined,
    );
    expect(out).toContain('M');
    expect(out).toContain('viewBox%3D%220%200%20');
  });
});
