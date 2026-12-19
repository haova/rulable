import type { Rule, StyleValue } from '../types.ts';
import type { ColorValue } from './color.ts';

export type GradientType = 'linear' | 'radial' | 'conic';
export type GradientSpace = 'oklch' | 'srgb' | 'none';
export type GradientStop = ColorValue | readonly [ColorValue, number | string];

export type GradientStopInput =
  | StyleValue<ColorValue>
  | readonly [StyleValue<ColorValue>, StyleValue<number | string>];

export interface GradientOptions {
  type?: GradientType;
  angle?: number | string;
  at?: string;
  shape?: 'circle' | 'ellipse';
  space?: GradientSpace;
}

function formatPosition(position: number | string): string {
  if (typeof position === 'string') return position;
  if (!Number.isFinite(position)) {
    throw new Error(`Invalid gradient stop position: ${position}`);
  }
  return `${Number((position * 100).toFixed(4))}%`;
}

function formatStop(stop: GradientStop): string {
  if (Array.isArray(stop)) {
    const [color, position] = stop as readonly [ColorValue, number | string];
    return `${color} ${formatPosition(position)}`;
  }
  return String(stop);
}

function formatAngle(angle: number | string): string {
  return typeof angle === 'number' ? `${angle}deg` : angle;
}

export function resolveGradient(
  stops: readonly GradientStop[],
  options: GradientOptions = {},
): string {
  if (!Array.isArray(stops) || stops.length < 2) {
    throw new Error('Gradient requires at least two color stops');
  }

  const { type = 'linear', angle, at, shape, space = 'oklch' } = options;
  const head: string[] = [];

  if (type === 'linear') {
    if (angle !== undefined) head.push(formatAngle(angle));
  } else if (type === 'radial') {
    if (shape) head.push(shape);
    if (at) head.push(`at ${at}`);
  } else if (type === 'conic') {
    if (angle !== undefined) head.push(`from ${formatAngle(angle)}`);
    if (at) head.push(`at ${at}`);
  } else {
    throw new Error(`Unknown gradient type: "${type}"`);
  }

  if (space !== 'none') head.push(`in ${space}`);

  const list = stops.map(formatStop);
  return `${type}-gradient(${[head.join(' '), ...list].filter(Boolean).join(', ')})`;
}

export function gradient(
  stops: StyleValue<readonly GradientStopInput[]>,
  options: StyleValue<GradientOptions> = {},
): Rule<string, [GradientStop[], GradientOptions]> {
  return {
    args: [stops, options],
    resolve: resolveGradient,
  } as Rule<string, [GradientStop[], GradientOptions]>;
}
