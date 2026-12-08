import { describe, expect, it } from 'vitest';
import { buildSkeletonFont } from '../examples/showcase/font';

describe('buildSkeletonFont', () => {
  it('builds a valid OTF binary buffer containing extracted glyphs', () => {
    const font = buildSkeletonFont(
      {
        strokeWidth: 1,
        cap: 'round',
        join: 'round',
      },
      'TestFont',
    );
    const buf = font.toArrayBuffer();
    const header = String.fromCharCode(...new Uint8Array(buf, 0, 4));
    expect(header).toBe('OTTO');
    expect(font.glyphs.length).toBe(76); // .notdef + 75 SKELETONS
    expect(font.hasChar('A')).toBe(true);
    expect(font.hasChar('a')).toBe(true);
    expect(font.hasChar('0')).toBe(true);

    const glyphA = font.charToGlyph('A');
    const bbox = glyphA.getBoundingBox();
    expect(Number.isFinite(bbox.x1)).toBe(true);
    expect(bbox.y2).toBeGreaterThan(bbox.y1);
    expect(glyphA.path.commands.length).toBeGreaterThan(4);
  });

  it('supports square/miter, jitter, and custom cell width without NaN', () => {
    const font = buildSkeletonFont({
      strokeWidth: 1.4,
      width: 8,
      jitter: 0.5,
      cap: 'square',
      join: 'miter',
      letterSpacing: 0.5,
      skew: 0.4,
      roundness: 0.15,
    });
    const buf = font.toArrayBuffer();
    expect(buf.byteLength).toBeGreaterThan(1000);
    const glyphR = font.charToGlyph('R');
    expect(glyphR.advanceWidth).toBe(Math.round((8 + 0.5) * 110));
    for (const cmd of glyphR.path.commands) {
      if ('x' in cmd) expect(Number.isFinite(cmd.x)).toBe(true);
      if ('y' in cmd) expect(Number.isFinite(cmd.y)).toBe(true);
    }
  });
});
