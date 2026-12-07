import type { Ref, Relationship } from '../types';
import { isPlainObject } from '../utils';

export type ColorFormat = 'oklch' | 'hex' | 'rgb' | 'rgba';
export type ColorTheme = 'light' | 'dark';

const L_MAX = 1;
const L_MAX_TINT = 0.98;
const L_MIN = 0.18;

const SURFACE_L: Record<ColorTheme, number> = {
  light: L_MAX,
  dark: L_MIN,
};

const CONTENT_L: Record<ColorTheme, number> = {
  light: L_MIN,
  dark: L_MAX,
};

const VALID_FORMATS = new Set<ColorFormat>(['oklch', 'hex', 'rgb', 'rgba']);

interface OklchColor {
  l: number;
  c: number;
  h: number;
  alpha: number;
}

interface SrgbColor {
  r: number;
  g: number;
  b: number;
  alpha: number;
}

const NUM = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)';
const OKLCH_PATTERN = new RegExp(
  `^oklch\\(\\s*(${NUM})(%?)\\s+(${NUM})\\s+(${NUM})(?:deg)?(?:\\s*/\\s*(${NUM})(%?))?\\s*\\)$`,
  'i',
);
const RGB_PATTERN = new RegExp(
  `^rgba?\\(\\s*(${NUM})(%?)(?:\\s*,\\s*|\\s+)(${NUM})(%?)(?:\\s*,\\s*|\\s+)(${NUM})(%?)(?:\\s*[,/]\\s*(${NUM})(%?))?\\s*\\)$`,
  'i',
);
const HEX_PATTERN = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

function srgbToOklch(input: SrgbColor): OklchColor {
  const [r, g, b] = [input.r, input.g, input.b].map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  return {
    l: L,
    c: Math.hypot(A, B),
    h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
    alpha: input.alpha,
  };
}

function oklchToSrgb(l: number, c: number, h: number) {
  const hue = (h * Math.PI) / 180;
  const A = c * Math.cos(hue);
  const B = c * Math.sin(hue);

  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;

  const [r, g, b] = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ].map((ch) => (ch <= 0.0031308 ? ch * 12.92 : 1.055 * ch ** (1 / 2.4) - 0.055));

  return { r, g, b };
}

function parseColorValue(input: string): OklchColor | null {
  const value = input.trim();

  const hex = HEX_PATTERN.exec(value)?.[1];
  if (hex) {
    const digits = hex.length <= 4 ? hex.replace(/./g, '$&$&') : hex;
    const [r, g, b, alpha = 1] = digits
      .match(/../g)!
      .map((pair) => parseInt(pair, 16) / 255);
    return srgbToOklch({ r, g, b, alpha });
  }

  const rgb = RGB_PATTERN.exec(value);
  if (rgb) {
    const [r, g, b] = [1, 3, 5].map((i) =>
      clamp01(Number(rgb[i]) / (rgb[i + 1] ? 100 : 255)),
    );
    const alpha =
      rgb[7] === undefined ? 1 : clamp01(Number(rgb[7]) / (rgb[8] ? 100 : 1));
    return srgbToOklch({ r, g, b, alpha });
  }

  const oklch = OKLCH_PATTERN.exec(value);
  if (!oklch) return null;

  const [, l, lPercent, c, h, alpha, alphaPercent] = oklch;
  const alphaValue =
    alpha === undefined
      ? 1
      : clamp01(alphaPercent ? Number(alpha) / 100 : Number(alpha));

  return {
    l: lPercent ? Number(l) / 100 : Number(l),
    c: Number(c),
    h: ((Number(h) % 360) + 360) % 360,
    alpha: alphaValue,
  };
}

function formatColorValue(input: OklchColor, format: ColorFormat): string {
  const round = (n: number) => Number(n.toFixed(4));
  const alpha = round(input.alpha);
  const bytes = () => {
    const { r, g, b } = oklchToSrgb(input.l, input.c, input.h);
    return [r, g, b].map((c) => Math.round(clamp01(c) * 255));
  };

  if (format === 'hex') {
    const channels =
      alpha === 1 ? bytes() : [...bytes(), Math.round(alpha * 255)];
    return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  }

  if (format === 'rgb') {
    const [r, g, b] = bytes();
    return alpha === 1
      ? `rgb(${r} ${g} ${b})`
      : `rgb(${r} ${g} ${b} / ${alpha})`;
  }

  if (format === 'rgba') {
    const [r, g, b] = bytes();
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  const c = round(input.c);
  const h = c === 0 ? 0 : round(input.h);
  const body = `${round(input.l)} ${c} ${h}`;
  return alpha === 1 ? `oklch(${body})` : `oklch(${body} / ${alpha})`;
}

function convertColor(value: unknown, format: ColorFormat): unknown {
  if (typeof value === 'string') {
    const parsed = parseColorValue(value);
    return parsed ? formatColorValue(parsed, format) : value;
  }

  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, convertColor(v, format)]),
    );
  }

  return value;
}

export function resolveColor<
  T extends string | Record<string, unknown> = string | Record<string, unknown>,
>(value: T, format: ColorFormat = 'oklch'): T {
  const safeFormat = VALID_FORMATS.has(format) ? format : 'oklch';
  return convertColor(value, safeFormat) as T;
}

export function color<
  T extends string | Record<string, unknown> = string | Record<string, unknown>,
>(
  anchor: T | Ref,
  format: ColorFormat | Ref = 'oklch',
): Relationship<T, [T, ColorFormat]> {
  return {
    args: [anchor, format],
    resolve: resolveColor,
  };
}

function isInSrgbGamut(l: number, c: number, h: number): boolean {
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

function fitChroma(l: number, c: number, h: number): number {
  if (c <= 0 || isInSrgbGamut(l, c, h)) return c;

  let lo = 0;
  let hi = c;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (isInSrgbGamut(l, mid, h)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return lo;
}

export function resolveSurface(
  theme: ColorTheme = 'light',
  format: ColorFormat = 'hex',
  tint?: string,
): string {
  const baseL = SURFACE_L[theme];
  const parsedTint = tint ? parseColorValue(tint) : null;
  const l = parsedTint && baseL === L_MAX ? L_MAX_TINT : baseL;
  const h = parsedTint ? parsedTint.h : 0;
  const c = parsedTint ? fitChroma(l, parsedTint.c * 0.1, h) : 0;

  return formatColorValue({ l, c, h, alpha: 1 }, format);
}

export function surface(
  theme: ColorTheme | Ref = 'light',
  format: ColorFormat | Ref = 'hex',
  tint?: string | Ref,
): Relationship<string, [ColorTheme, ColorFormat, string?]> {
  return {
    args: tint === undefined ? [theme, format] : [theme, format, tint],
    resolve: resolveSurface,
  };
}

export function resolveContent(
  theme: ColorTheme = 'light',
  format: ColorFormat = 'hex',
  tint?: string,
): string {
  const baseL = CONTENT_L[theme];
  const parsedTint = tint ? parseColorValue(tint) : null;
  const l = parsedTint && baseL === L_MAX ? L_MAX_TINT : baseL;
  const h = parsedTint ? parsedTint.h : 0;
  const c = parsedTint ? fitChroma(l, parsedTint.c * 0.1, h) : 0;

  return formatColorValue({ l, c, h, alpha: 1 }, format);
}

export function content(
  theme: ColorTheme | Ref = 'light',
  format: ColorFormat | Ref = 'hex',
  tint?: string | Ref,
): Relationship<string, [ColorTheme, ColorFormat, string?]> {
  return {
    args: tint === undefined ? [theme, format] : [theme, format, tint],
    resolve: resolveContent,
  };
}

export const WCAG_CONTRAST = {
  AA_LARGE: 0.4,
  AA: 0.5,
  AAA: 0.6,
} as const;

export function contrastRatio(l1: number, l2: number): number {
  return Number(Math.abs(l1 - l2).toFixed(4));
}

export function resolveColorMix(
  first: string,
  second: string,
  amount = 0.5,
  format: ColorFormat = 'hex',
): string {
  const t = Number.isFinite(amount) ? clamp01(amount) : 0.5;
  const start = parseColorValue(first);
  const end = parseColorValue(second);

  if (!start || !end) {
    return t >= 0.5 && end ? second : first;
  }

  let h: number;
  if (start.c === 0) {
    h = end.h;
  } else if (end.c === 0) {
    h = start.h;
  } else {
    let diff = end.h - start.h;
    if (diff > 180) diff -= 360;
    else if (diff < -180) diff += 360;
    h = (((start.h + diff * t) % 360) + 360) % 360;
  }

  return formatColorValue(
    {
      l: start.l + (end.l - start.l) * t,
      c: start.c + (end.c - start.c) * t,
      h,
      alpha: start.alpha + (end.alpha - start.alpha) * t,
    },
    format,
  );
}

export function colorMix(
  first: string | Ref,
  second: string | Ref,
  amount: number | Ref = 0.5,
  format: ColorFormat | Ref = 'hex',
): Relationship<string, [string, string, number, ColorFormat]> {
  return {
    args: [first, second, amount, format],
    resolve: resolveColorMix,
  };
}

export function resolveContrastColor(
  color: string,
  against: string,
  targetDeltaL: number,
  format: ColorFormat = 'hex',
): string {
  const fg = parseColorValue(color);
  const bg = parseColorValue(against);

  if (!fg || !bg) return color;

  const delta = Number.isFinite(targetDeltaL) ? Math.abs(targetDeltaL) : 0;
  const l =
    Math.abs(fg.l - bg.l) >= delta
      ? fg.l
      : bg.l < 0.5
        ? Math.min(1, bg.l + delta)
        : Math.max(0, bg.l - delta);
  const c = fitChroma(l, fg.c, fg.h);

  return formatColorValue({ l, c, h: fg.h, alpha: fg.alpha }, format);
}

export function contrastColor(
  first: string | Ref,
  second: string | Ref,
  targetDeltaL: number | Ref,
  format: ColorFormat | Ref = 'hex',
): Relationship<string, [string, string, number, ColorFormat]> {
  return {
    args: [first, second, targetDeltaL, format],
    resolve: resolveContrastColor,
  };
}

export function resolveRotateHue(
  color: string,
  deg: number,
  format: ColorFormat = 'hex',
): string {
  const fg = parseColorValue(color);
  if (!fg) return color;

  const shift = Number.isFinite(deg) ? deg : 0;
  const h = (((fg.h + shift) % 360) + 360) % 360;
  const c = fitChroma(fg.l, fg.c, h);

  return formatColorValue({ l: fg.l, c, h, alpha: fg.alpha }, format);
}

export function rotateHue(
  color: string | Ref,
  deg: number | Ref,
  format: ColorFormat | Ref = 'hex',
): Relationship<string, [string, number, ColorFormat]> {
  return {
    args: [color, deg, format],
    resolve: resolveRotateHue,
  };
}

export const COLOR_HARMONY = {
  monochromatic: [0.15, -0.15],
  complementary: [180],
  analogous: [-30, 30],
  triadic: [120, 240],
  tetradic: [90, 180, 270],
} as const;

export type ColorHarmony = keyof typeof COLOR_HARMONY;

export function resolveHarmony(
  color: string,
  type: ColorHarmony,
  names?: string[],
  format: ColorFormat = 'hex',
): Record<string, string> {
  if (type === 'monochromatic') {
    const fg = parseColorValue(color);
    if (!fg) return {};
    const shifts =
      fg.l < 0.25 ? [0.15, 0.3] : fg.l > 0.75 ? [-0.15, -0.3] : [0.15, -0.15];
    return Object.fromEntries(
      shifts.map((deltaL, index) => {
        const l = clamp01(fg.l + deltaL);
        const c = fitChroma(l, fg.c, fg.h);
        return [
          names?.[index] ?? String(index),
          formatColorValue({ l, c, h: fg.h, alpha: fg.alpha }, format),
        ];
      }),
    );
  }

  const angles = COLOR_HARMONY[type] ?? [];
  return Object.fromEntries(
    angles.map((deg, index) => [
      names?.[index] ?? String(index),
      resolveRotateHue(color, deg, format),
    ]),
  );
}

export function harmony(
  color: string | Ref,
  type: ColorHarmony | Ref,
  names?: string[] | Ref,
  format: ColorFormat | Ref = 'hex',
): Relationship<
  Record<string, string>,
  [string, ColorHarmony, string[] | undefined, ColorFormat]
> {
  return {
    args: [color, type, names, format],
    resolve: resolveHarmony,
  };
}
