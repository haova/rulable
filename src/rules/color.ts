import type { Ref, Rule } from '../types.ts';
import { clamp } from '../utils.ts';
import { Value } from '../value.ts';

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
  return clamp(n, 0, 1);
}

export type ColorValue = string | Color;

export class Color extends Value {
  readonly l: number;
  readonly c: number;
  readonly h: number;
  readonly alpha: number;
  readonly colorFormat: ColorFormat;

  constructor(
    l: number,
    c: number,
    h: number,
    alpha = 1,
    format: ColorFormat = 'oklch',
  ) {
    super();
    this.l = l;
    this.c = c;
    this.h = ((h % 360) + 360) % 360;
    this.alpha = clamp01(alpha);
    this.colorFormat = VALID_FORMATS.has(format) ? format : 'oklch';
  }

  private static fromSrgb(
    r: number,
    g: number,
    b: number,
    alpha: number,
    format: ColorFormat,
  ): Color {
    const [lr, lg, lb] = [r, g, b].map((c) =>
      c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
    );

    const l = Math.cbrt(
      0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
    );
    const m = Math.cbrt(
      0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
    );
    const s = Math.cbrt(
      0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
    );

    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

    return new Color(
      L,
      Math.hypot(A, B),
      (Math.atan2(B, A) * 180) / Math.PI,
      alpha,
      format,
    );
  }

  static parse(input: unknown, format?: ColorFormat): Color | null {
    if (input instanceof Color) {
      return format ? input.withFormat(format) : input;
    }

    if (typeof input !== 'string') return null;

    const value = input.trim();
    const targetFormat = format ?? 'oklch';

    const hex = HEX_PATTERN.exec(value)?.[1];
    if (hex) {
      const digits = hex.length <= 4 ? hex.replace(/./g, '$&$&') : hex;
      const [r, g, b, alpha = 1] = digits
        .match(/../g)!
        .map((pair) => parseInt(pair, 16) / 255);
      return Color.fromSrgb(r, g, b, alpha, targetFormat);
    }

    const rgb = RGB_PATTERN.exec(value);
    if (rgb) {
      const [r, g, b] = [1, 3, 5].map((i) =>
        clamp01(Number(rgb[i]) / (rgb[i + 1] ? 100 : 255)),
      );
      const alpha =
        rgb[7] === undefined ? 1 : clamp01(Number(rgb[7]) / (rgb[8] ? 100 : 1));
      return Color.fromSrgb(r, g, b, alpha, targetFormat);
    }

    const oklch = OKLCH_PATTERN.exec(value);
    if (!oklch) return null;

    const [, l, lPercent, c, h, alpha, alphaPercent] = oklch;
    const alphaValue =
      alpha === undefined
        ? 1
        : clamp01(alphaPercent ? Number(alpha) / 100 : Number(alpha));

    return new Color(
      lPercent ? Number(l) / 100 : Number(l),
      Number(c),
      Number(h),
      alphaValue,
      targetFormat,
    );
  }

  private toSrgb(c = this.c) {
    const hue = (this.h * Math.PI) / 180;
    const A = c * Math.cos(hue);
    const B = c * Math.sin(hue);

    const l_ = (this.l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m_ = (this.l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s_ = (this.l - 0.0894841775 * A - 1.291485548 * B) ** 3;

    const [r, g, b] = [
      4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
      -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
      -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
    ].map((ch) =>
      ch <= 0.0031308 ? ch * 12.92 : 1.055 * ch ** (1 / 2.4) - 0.055,
    );

    return { r, g, b };
  }

  private isInSrgbGamut(c = this.c): boolean {
    const { r, g, b } = this.toSrgb(c);
    return (
      r >= -1e-4 &&
      r <= 1 + 1e-4 &&
      g >= -1e-4 &&
      g <= 1 + 1e-4 &&
      b >= -1e-4 &&
      b <= 1 + 1e-4
    );
  }

  fitChroma(): Color {
    if (this.c <= 0 || this.isInSrgbGamut()) {
      return this;
    }

    let lo = 0;
    let hi = this.c;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (this.isInSrgbGamut(mid)) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    return new Color(this.l, lo, this.h, this.alpha, this.colorFormat);
  }

  mix(other: Color, amount = 0.5): Color {
    const t = Number.isFinite(amount) ? clamp01(amount) : 0.5;
    let h: number;

    if (this.c === 0) {
      h = other.h;
    } else if (other.c === 0) {
      h = this.h;
    } else {
      let diff = other.h - this.h;
      if (diff > 180) diff -= 360;
      else if (diff < -180) diff += 360;
      h = this.h + diff * t;
    }

    return new Color(
      this.l + (other.l - this.l) * t,
      this.c + (other.c - this.c) * t,
      h,
      this.alpha + (other.alpha - this.alpha) * t,
      this.colorFormat,
    );
  }

  contrast(against: Color, targetDeltaL: number): Color {
    const delta = Number.isFinite(targetDeltaL) ? Math.abs(targetDeltaL) : 0;
    const l =
      Math.abs(this.l - against.l) >= delta
        ? this.l
        : against.l < 0.5
          ? Math.min(1, against.l + delta)
          : Math.max(0, against.l - delta);

    return new Color(l, this.c, this.h, this.alpha, this.colorFormat).fitChroma();
  }

  rotateHue(deg: number): Color {
    const shift = Number.isFinite(deg) ? deg : 0;
    return new Color(
      this.l,
      this.c,
      this.h + shift,
      this.alpha,
      this.colorFormat,
    ).fitChroma();
  }

  shiftLightness(deltaL: number): Color {
    return new Color(
      clamp01(this.l + deltaL),
      this.c,
      this.h,
      this.alpha,
      this.colorFormat,
    ).fitChroma();
  }

  opacity(alpha: number): Color {
    const nextAlpha = Number.isFinite(alpha) ? clamp01(alpha) : this.alpha;
    return new Color(this.l, this.c, this.h, nextAlpha, this.colorFormat);
  }

  withFormat(format: ColorFormat): Color {
    const safeFormat = VALID_FORMATS.has(format) ? format : 'oklch';
    if (safeFormat === this.colorFormat) return this;
    return new Color(this.l, this.c, this.h, this.alpha, safeFormat);
  }

  toString(format: ColorFormat = this.colorFormat): string {
    const safeFormat = VALID_FORMATS.has(format) ? format : this.colorFormat;
    const round = (n: number) => Number(n.toFixed(4));
    const alpha = round(this.alpha);
    const bytes = () => {
      const { r, g, b } = this.toSrgb();
      return [r, g, b].map((c) => Math.round(clamp01(c) * 255));
    };

    if (safeFormat === 'hex') {
      const channels =
        alpha === 1 ? bytes() : [...bytes(), Math.round(alpha * 255)];
      return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    }

    if (safeFormat === 'rgb') {
      const [r, g, b] = bytes();
      return alpha === 1
        ? `rgb(${r} ${g} ${b})`
        : `rgb(${r} ${g} ${b} / ${alpha})`;
    }

    if (safeFormat === 'rgba') {
      const [r, g, b] = bytes();
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    const c = round(this.c);
    const h = c === 0 ? 0 : round(this.h);
    const body = `${round(this.l)} ${c} ${h}`;
    return alpha === 1 ? `oklch(${body})` : `oklch(${body} / ${alpha})`;
  }
}

export function resolveColor(
  value: ColorValue,
  format: ColorFormat = 'oklch',
): ColorValue {
  return Color.parse(value, format) ?? value;
}

export function color(
  anchor: ColorValue | Ref,
  format: ColorFormat | Ref = 'oklch',
): Rule<ColorValue, [ColorValue, ColorFormat]> {
  return {
    args: [anchor, format],
    resolve: resolveColor,
  };
}

export function resolveSurface(
  theme: ColorTheme = 'light',
  format: ColorFormat = 'hex',
  tint?: ColorValue,
): Color {
  const baseL = SURFACE_L[theme];
  const parsedTint = tint ? Color.parse(tint) : null;
  const l = parsedTint && baseL === L_MAX ? L_MAX_TINT : baseL;
  const h = parsedTint ? parsedTint.h : 0;
  const c = parsedTint ? parsedTint.c * 0.1 : 0;

  return new Color(l, c, h, 1, format).fitChroma();
}

export function surface(
  theme: ColorTheme | Ref = 'light',
  format: ColorFormat | Ref = 'hex',
  tint?: ColorValue | Ref,
): Rule<Color, [ColorTheme, ColorFormat, ColorValue?]> {
  return {
    args: tint === undefined ? [theme, format] : [theme, format, tint],
    resolve: resolveSurface,
  };
}

export function resolveContent(
  theme: ColorTheme = 'light',
  format: ColorFormat = 'hex',
  tint?: ColorValue,
): Color {
  const baseL = CONTENT_L[theme];
  const parsedTint = tint ? Color.parse(tint) : null;
  const l = parsedTint && baseL === L_MAX ? L_MAX_TINT : baseL;
  const h = parsedTint ? parsedTint.h : 0;
  const c = parsedTint ? parsedTint.c * 0.1 : 0;

  return new Color(l, c, h, 1, format).fitChroma();
}

export function content(
  theme: ColorTheme | Ref = 'light',
  format: ColorFormat | Ref = 'hex',
  tint?: ColorValue | Ref,
): Rule<Color, [ColorTheme, ColorFormat, ColorValue?]> {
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
  first: ColorValue,
  second: ColorValue,
  amount = 0.5,
  format: ColorFormat = 'hex',
): ColorValue {
  const t = Number.isFinite(amount) ? clamp01(amount) : 0.5;
  const start = Color.parse(first);
  const end = Color.parse(second);

  if (!start || !end) {
    return t >= 0.5 && end ? second : first;
  }

  return start.mix(end, t).withFormat(format);
}

export function colorMix(
  first: ColorValue | Ref,
  second: ColorValue | Ref,
  amount: number | Ref = 0.5,
  format: ColorFormat | Ref = 'hex',
): Rule<ColorValue, [ColorValue, ColorValue, number, ColorFormat]> {
  return {
    args: [first, second, amount, format],
    resolve: resolveColorMix,
  };
}

export function resolveContrastColor(
  color: ColorValue,
  against: ColorValue,
  targetDeltaL: number,
  format: ColorFormat = 'hex',
): ColorValue {
  const fg = Color.parse(color);
  const bg = Color.parse(against);

  if (!fg || !bg) return color;

  return fg.contrast(bg, targetDeltaL).withFormat(format);
}

export function contrastColor(
  first: ColorValue | Ref,
  second: ColorValue | Ref,
  targetDeltaL: number | Ref,
  format: ColorFormat | Ref = 'hex',
): Rule<ColorValue, [ColorValue, ColorValue, number, ColorFormat]> {
  return {
    args: [first, second, targetDeltaL, format],
    resolve: resolveContrastColor,
  };
}

export function resolveRotateHue(
  color: ColorValue,
  deg: number,
  format: ColorFormat = 'hex',
): ColorValue {
  const fg = Color.parse(color);
  if (!fg) return color;

  return fg.rotateHue(deg).withFormat(format);
}

export function rotateHue(
  color: ColorValue | Ref,
  deg: number | Ref,
  format: ColorFormat | Ref = 'hex',
): Rule<ColorValue, [ColorValue, number, ColorFormat]> {
  return {
    args: [color, deg, format],
    resolve: resolveRotateHue,
  };
}

export function resolveOpacity(
  color: ColorValue,
  alpha: number,
  format: ColorFormat = 'hex',
): ColorValue {
  const fg = Color.parse(color);
  if (!fg) return color;

  return fg.opacity(alpha).withFormat(format);
}

export function opacity(
  color: ColorValue | Ref,
  alpha: number | Ref,
  format: ColorFormat | Ref = 'hex',
): Rule<ColorValue, [ColorValue, number, ColorFormat]> {
  return {
    args: [color, alpha, format],
    resolve: resolveOpacity,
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
  color: ColorValue,
  type: ColorHarmony,
  names?: string[],
  format: ColorFormat = 'hex',
): Record<string, ColorValue> {
  const fg = Color.parse(color);
  if (!fg) return {};

  if (type === 'monochromatic') {
    const shifts =
      fg.l < 0.25 ? [0.15, 0.3] : fg.l > 0.75 ? [-0.15, -0.3] : [0.15, -0.15];
    return Object.fromEntries(
      shifts.map((deltaL, index) => [
        names?.[index] ?? String(index),
        fg.shiftLightness(deltaL).withFormat(format),
      ]),
    );
  }

  const angles = COLOR_HARMONY[type] ?? [];
  return Object.fromEntries(
    angles.map((deg, index) => [
      names?.[index] ?? String(index),
      fg.rotateHue(deg).withFormat(format),
    ]),
  );
}

export function harmony(
  color: ColorValue | Ref,
  type: ColorHarmony | Ref,
  names?: string[] | Ref,
  format: ColorFormat | Ref = 'hex',
): Rule<
  Record<string, ColorValue>,
  [ColorValue, ColorHarmony, string[] | undefined, ColorFormat]
> {
  return {
    args: [color, type, names, format],
    resolve: resolveHarmony,
  };
}
