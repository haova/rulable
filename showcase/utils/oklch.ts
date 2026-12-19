import { Color, type ColorValue } from '../../src/rules/color';

export interface OklchCoords {
  l: number;
  c: number;
  h: number;
}

export const MAX_CHROMA = 0.4;
const LUT_BINS = 720;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeHue(hue: number): number {
  if (!Number.isFinite(hue)) return 0;
  return ((hue % 360) + 360) % 360;
}

function linearToSrgbChannel(ch: number): number {
  return ch <= 0.0031308 ? ch * 12.92 : 1.055 * ch ** (1 / 2.4) - 0.055;
}

export function oklchToSrgb(
  l: number,
  c: number,
  h: number,
): { r: number; g: number; b: number } {
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);

  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return {
    r: linearToSrgbChannel(
      4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    ),
    g: linearToSrgbChannel(
      -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    ),
    b: linearToSrgbChannel(
      -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
    ),
  };
}

export function isInSrgbGamut(l: number, c: number, h: number): boolean {
  if (l <= 0 || l >= 1) return c <= 0;
  const { r, g, b } = oklchToSrgb(l, c, h);
  return (
    r >= -1e-4 &&
    r <= 1 + 1e-4 &&
    g >= -1e-4 &&
    g <= 1 + 1e-4 &&
    b >= -1e-4 &&
    b <= 1 + 1e-4
  );
}

export function maxChroma(l: number, h: number): number {
  const safeL = clamp(l, 0, 1);
  if (safeL <= 0 || safeL >= 1) return 0;

  const safeH = normalizeHue(h);
  let lo = 0;
  let hi = MAX_CHROMA;

  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    if (isInSrgbGamut(safeL, mid, safeH)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return lo;
}

export function buildChromaLut(l: number, bins = LUT_BINS): Float32Array {
  const lut = new Float32Array(bins);
  const safeL = clamp(l, 0, 1);
  if (safeL <= 0 || safeL >= 1) return lut;

  for (let i = 0; i < bins; i++) {
    lut[i] = maxChroma(safeL, (i / bins) * 360);
  }
  return lut;
}

export function sampleChromaLut(lut: Float32Array, hue: number): number {
  const bins = lut.length;
  if (bins === 0) return 0;
  const pos = (normalizeHue(hue) / 360) * bins;
  const i0 = Math.floor(pos) % bins;
  const i1 = (i0 + 1) % bins;
  const t = pos - Math.floor(pos);
  return lut[i0] + (lut[i1] - lut[i0]) * t;
}

export function oklchToHex(l: number, c: number, h: number): string {
  const safeL = clamp(Number.isFinite(l) ? l : 0, 0, 1);
  if (safeL <= 0) return '#000000';
  if (safeL >= 1) return '#ffffff';

  const safeC = Math.max(0, Number.isFinite(c) ? c : 0);
  const safeH = normalizeHue(h);
  return new Color(safeL, safeC, safeH, 1, 'hex').fitChroma().toString('hex');
}

export function parseColorToHex(value: ColorValue): string | null {
  const parsed = Color.parse(value);
  if (!parsed) return null;
  return oklchToHex(parsed.l, parsed.c, parsed.h);
}

export function parseOklch(value: ColorValue, fallbackHue = 0): OklchCoords {
  const parsed = Color.parse(value);
  if (!parsed) {
    return { l: 0.5, c: 0, h: normalizeHue(fallbackHue) };
  }

  const rawL = clamp(parsed.l, 0, 1);
  const l = rawL >= 1 - 1e-6 ? 1 : rawL <= 1e-6 ? 0 : rawL;
  const c = l <= 0 || l >= 1 || parsed.c <= 1e-4 ? 0 : Math.max(0, parsed.c);
  const h = c === 0 ? normalizeHue(fallbackHue) : normalizeHue(parsed.h);

  return { l, c, h };
}

export function wheelOffsetToOklch(
  dx: number,
  dy: number,
  radius: number,
  l: number,
  fallbackHue = 0,
): OklchCoords & { ratio: number } {
  const safeL = clamp(l, 0, 1);
  const dist = Math.hypot(dx, dy);
  const ratio = radius > 0 ? Math.min(1, dist / radius) : 0;
  const h =
    dist < 1e-6
      ? normalizeHue(fallbackHue)
      : normalizeHue((Math.atan2(dx, -dy) * 180) / Math.PI);
  const c = ratio * maxChroma(safeL, h);

  return { l: safeL, c, h, ratio };
}

export function oklchToWheelOffset(
  c: number,
  h: number,
  l: number,
  radius: number,
): { x: number; y: number; ratio: number } {
  const mc = maxChroma(l, h);
  const ratio = mc > 1e-6 ? clamp(c / mc, 0, 1) : 0;
  const rad = (normalizeHue(h) * Math.PI) / 180;
  return {
    x: ratio * radius * Math.sin(rad),
    y: -ratio * radius * Math.cos(rad),
    ratio,
  };
}

export function renderOklchWheel(
  ctx: CanvasRenderingContext2D,
  pxSize: number,
  dpr: number,
  l: number,
): void {
  const image = ctx.createImageData(pxSize, pxSize);
  const data = image.data;
  const center = pxSize * 0.5;
  const radius = Math.max(1, center - dpr);
  const safeL = clamp(l, 0, 1);
  const lut = buildChromaLut(safeL);
  const invDpr = 1 / Math.max(1, dpr);

  for (let py = 0; py < pxSize; py++) {
    const dy = py + 0.5 - center;
    for (let px = 0; px < pxSize; px++) {
      const dx = px + 0.5 - center;
      const dist = Math.hypot(dx, dy);
      if (dist > radius + dpr) continue;

      const edgeAlpha =
        dist > radius ? Math.max(0, 1 - (dist - radius) * invDpr) : 1;
      const ratio = Math.min(1, dist / radius);
      const h =
        dist < 1e-6 ? 0 : ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      const c = ratio * sampleChromaLut(lut, h);
      const { r, g, b } = oklchToSrgb(safeL, c, h);

      const idx = (py * pxSize + px) * 4;
      data[idx] = Math.round(clamp(r, 0, 1) * 255);
      data[idx + 1] = Math.round(clamp(g, 0, 1) * 255);
      data[idx + 2] = Math.round(clamp(b, 0, 1) * 255);
      data[idx + 3] = Math.round(edgeAlpha * 255);
    }
  }

  ctx.putImageData(image, 0, 0);
}
