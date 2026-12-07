import type { Ref, Relationship } from '../types';
import { isPlainObject } from '../utils';

export type ColorFormat = 'oklch' | 'hex' | 'rgb' | 'rgba';
export type ColorTheme = 'light' | 'dark';

const LIGHT_L = 1;
const DARK_L = 0.18;

const SURFACE_L: Record<ColorTheme, number> = {
  light: LIGHT_L,
  dark: DARK_L,
};

const CONTENT_L: Record<ColorTheme, number> = {
  light: DARK_L,
  dark: LIGHT_L,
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

  const body = `${round(input.l)} ${round(input.c)} ${round(input.h)}`;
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

export function resolveSurface(
  theme: ColorTheme = 'light',
  format: ColorFormat = 'hex',
): string {
  const l = SURFACE_L[theme] ?? SURFACE_L.light;
  const safeFormat = VALID_FORMATS.has(format) ? format : 'hex';
  return formatColorValue({ l, c: 0, h: 0, alpha: 1 }, safeFormat);
}

export function surface(
  theme: ColorTheme | Ref = 'light',
  format: ColorFormat | Ref = 'hex',
): Relationship<string, [ColorTheme, ColorFormat]> {
  return {
    args: [theme, format],
    resolve: resolveSurface,
  };
}

export function resolveContent(
  theme: ColorTheme = 'light',
  format: ColorFormat = 'hex',
): string {
  const l = CONTENT_L[theme] ?? CONTENT_L.light;
  const safeFormat = VALID_FORMATS.has(format) ? format : 'hex';
  return formatColorValue({ l, c: 0, h: 0, alpha: 1 }, safeFormat);
}

export function content(
  theme: ColorTheme | Ref = 'light',
  format: ColorFormat | Ref = 'hex',
): Relationship<string, [ColorTheme, ColorFormat]> {
  return {
    args: [theme, format],
    resolve: resolveContent,
  };
}
