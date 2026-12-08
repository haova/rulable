import { describe, expect, it } from 'vitest';
import {
  buildChromaLut,
  isInSrgbGamut,
  maxChroma,
  normalizeHue,
  oklchToHex,
  oklchToWheelOffset,
  parseColorToHex,
  parseOklch,
  sampleChromaLut,
  wheelOffsetToOklch,
} from '../examples/showcase/oklch';
import { Color } from '../src/rules/color';

describe('oklch color wheel helpers', () => {
  it('outputs valid lowercase 6-digit hex colors and handles boundary lightness', () => {
    expect(oklchToHex(0, 0.2, 180)).toBe('#000000');
    expect(oklchToHex(1, 0.2, 180)).toBe('#ffffff');
    expect(oklchToHex(0.7845, 0.1325, 181.912)).toBe('#2dd4bf');
    expect(oklchToHex(0.628, 0.2577, 29.2339)).toBe('#ff0000');
    expect(oklchToHex(0.7, 0.9, 140)).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('normalizes hue angles into [0, 360)', () => {
    expect(normalizeHue(-90)).toBe(270);
    expect(normalizeHue(450)).toBe(90);
    expect(normalizeHue(Number.NaN)).toBe(0);
  });

  it('computes maxChroma within sRGB gamut and interpolates LUT accurately', () => {
    expect(maxChroma(0, 120)).toBe(0);
    expect(maxChroma(1, 120)).toBe(0);

    const mc = maxChroma(0.7, 145);
    expect(mc).toBeGreaterThan(0.1);
    expect(isInSrgbGamut(0.7, mc, 145)).toBe(true);
    expect(isInSrgbGamut(0.7, mc + 0.01, 145)).toBe(false);

    const lut = buildChromaLut(0.7);
    expect(Math.abs(sampleChromaLut(lut, 145) - mc)).toBeLessThan(0.002);
  });

  it('maps wheel pointer coordinates to OKLCH and back consistently', () => {
    const radius = 100;
    const l = 0.72;

    const top = wheelOffsetToOklch(0, -100, radius, l);
    expect(top.h).toBeCloseTo(0, 5);
    expect(top.ratio).toBeCloseTo(1, 5);
    expect(top.c).toBeCloseTo(maxChroma(l, 0), 5);

    const right = wheelOffsetToOklch(50, 0, radius, l);
    expect(right.h).toBeCloseTo(90, 5);
    expect(right.ratio).toBeCloseTo(0.5, 5);

    const center = wheelOffsetToOklch(0, 0, radius, l, 215);
    expect(center.c).toBe(0);
    expect(center.h).toBe(215);
    expect(center.ratio).toBe(0);

    const back = oklchToWheelOffset(right.c, right.h, l, radius);
    expect(back.x).toBeCloseTo(50, 3);
    expect(back.y).toBeCloseTo(0, 3);
    expect(back.ratio).toBeCloseTo(0.5, 3);
  });

  it('parses Color instances, hex, rgb, and oklch inputs preserving fallback hue for grays', () => {
    const colorObj = new Color(0.7845, 0.1325, 181.912, 1, 'hex');
    expect(parseColorToHex(colorObj)).toBe('#2dd4bf');
    expect(parseColorToHex('oklch(0.628 0.2577 29.2339)')).toBe('#ff0000');
    expect(parseColorToHex('rgb(15 118 110)')).toBe('#0f766e');
    expect(parseColorToHex('#33669980')).toBe('#336699');
    expect(parseColorToHex('invalid')).toBeNull();

    const gray = parseOklch('#ffffff', 180);
    expect(gray).toEqual({ l: 1, c: 0, h: 180 });
  });
});
