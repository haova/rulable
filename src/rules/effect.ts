import type { Rule, StyleValue } from '../types.ts';
import { clamp } from '../utils.ts';
import type { ColorValue } from './color.ts';
import { Dimension } from './dimension.ts';

export type LightPreset = 'top' | 'top-left' | 'top-right' | 'center';

export interface LightSource {
  angle?: number | LightPreset;
  altitude?: number;
  diffusion?: number;
}

export type LightInput =
  | number
  | LightPreset
  | readonly [angle: number, altitude: number]
  | LightSource;

export interface ShadowOptions {
  spread?: number | string;
  inset?: boolean;
}

const DEFAULT_ANGLE = 105;
const DEFAULT_ALTITUDE = 45;
const DEFAULT_DIFFUSION = 0.5;
const DEFAULT_COLOR = 'rgb(0 0 0 / 0.16)';

const LIGHT_PRESETS: Record<
  LightPreset,
  { angle?: number; altitude?: number }
> = {
  top: { angle: 90 },
  'top-left': { angle: 135 },
  'top-right': { angle: 45 },
  center: { altitude: 90 },
};

function normalizeLight(input: LightInput = {}): {
  angle: number;
  altitude: number;
  diffusion: number;
} {
  let raw: LightSource;

  if (typeof input === 'number') {
    raw = { angle: input };
  } else if (typeof input === 'string') {
    raw = LIGHT_PRESETS[input];
    if (!raw) {
      throw new Error(`Unknown light preset: "${input}"`);
    }
  } else if (Array.isArray(input)) {
    raw = { angle: input[0], altitude: input[1] };
  } else {
    raw = input as LightSource;
  }

  let angle = DEFAULT_ANGLE;
  let altitude = raw.altitude ?? DEFAULT_ALTITUDE;

  if (typeof raw.angle === 'string') {
    const preset = LIGHT_PRESETS[raw.angle];
    if (!preset) {
      throw new Error(`Unknown light preset: "${raw.angle}"`);
    }
    angle = preset.angle ?? DEFAULT_ANGLE;
    if (raw.altitude === undefined && preset.altitude !== undefined) {
      altitude = preset.altitude;
    }
  } else if (typeof raw.angle === 'number') {
    angle = raw.angle;
  }

  const diffusion = clamp(raw.diffusion ?? DEFAULT_DIFFUSION, 0, 1);

  return {
    angle,
    altitude: clamp(altitude, 0, 90),
    diffusion,
  };
}

export function resolveShadow(
  elevation: number | string,
  color: ColorValue = DEFAULT_COLOR,
  light: LightInput = {},
  options: ShadowOptions = {},
): string {
  const dim = Dimension.from(elevation, 'px');
  if (dim.unit === '%') {
    throw new Error('Shadow elevation does not support percentage units');
  }

  const { angle, altitude, diffusion } = normalizeLight(light);

  const radAlt = (altitude * Math.PI) / 180;
  const radAngle = (angle * Math.PI) / 180;

  const offset = dim.value * Math.cos(radAlt);
  const offsetX = -offset * Math.cos(radAngle);
  const offsetY = offset * Math.sin(radAngle);
  const blur = dim.value * diffusion;

  const parts = [
    ...(options.inset ? ['inset'] : []),
    dim.withValue(offsetX).toString(),
    dim.withValue(offsetY).toString(),
    dim.withValue(blur).toString(),
  ];

  if (options.spread !== undefined) {
    const spread =
      typeof options.spread === 'number'
        ? dim.withValue(options.spread).toString()
        : options.spread;
    parts.push(spread);
  }

  parts.push(String(color));
  return parts.join(' ');
}

export function shadow(
  elevation: StyleValue<number | string>,
  color?: StyleValue<ColorValue | undefined>,
  light: StyleValue<LightInput> = {},
  options: StyleValue<ShadowOptions> = {},
): Rule<
  string,
  [number | string, ColorValue | undefined, LightInput, ShadowOptions]
> {
  return {
    args: [elevation, color, light, options],
    resolve: resolveShadow,
  };
}
