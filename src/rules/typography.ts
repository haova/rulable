import type { Rule, StyleValue } from '../types.ts';
import { isPlainObject } from '../utils.ts';
import { Dimension, type DimensionValue } from './dimension.ts';

export type SizeTarget =
  DimensionValue | readonly DimensionValue[] | Record<string, DimensionValue>;

export type MappedSizeResult<
  T extends SizeTarget,
  V,
> = T extends readonly unknown[]
  ? V[]
  : T extends Record<string, DimensionValue>
    ? Record<string, V>
    : V;

export interface LeadingOptions {
  base?: number;
  min?: number;
  baseSize?: DimensionValue;
  baseTracking?: DimensionValue;
}

export interface TrackingOptions {
  base?: DimensionValue;
  slope?: DimensionValue;
  baseSize?: DimensionValue;
}

const DEFAULT_LEADING_BASE = 1.6;
const DEFAULT_LEADING_MIN = 1.05;
const DEFAULT_TRACKING_BASE = '0em';
const DEFAULT_TRACKING_SLOPE = '0.018em';
const PX_PER_REM = 16;

function toComparableLength(dim: Dimension): number {
  const unit = dim.unit.toLowerCase();
  if (unit === 'px') return dim.value;
  if (unit === 'rem') return dim.value * PX_PER_REM;
  return dim.value;
}

function sizeRatio(size: DimensionValue, baseSize?: DimensionValue): number {
  const dim = Dimension.from(size);
  if (dim.value <= 0) {
    throw new Error(`Typography size must be positive: "${dim.toString()}"`);
  }

  const baseDim =
    baseSize !== undefined
      ? Dimension.from(baseSize)
      : new Dimension(1, dim.unit ? 'rem' : '');
  if (baseDim.value <= 0) {
    throw new Error(
      `Typography baseSize must be positive: "${baseDim.toString()}"`,
    );
  }

  const unit = dim.unit.toLowerCase();
  const baseUnit = baseDim.unit.toLowerCase();
  if (unit === baseUnit) {
    return dim.value / baseDim.value;
  }

  const convertible = new Set(['px', 'rem']);
  if (convertible.has(unit) && convertible.has(baseUnit)) {
    return toComparableLength(dim) / toComparableLength(baseDim);
  }

  throw new Error(
    `Incompatible typography size units: "${dim.unit || 'unitless'}" and "${baseDim.unit || 'unitless'}"`,
  );
}

function mapSizeTarget<T extends SizeTarget, V>(
  target: T,
  compute: (size: DimensionValue) => V,
): MappedSizeResult<T, V> {
  if (Array.isArray(target)) {
    return target.map((item) => compute(item)) as MappedSizeResult<T, V>;
  }
  if (isPlainObject(target)) {
    return Object.fromEntries(
      Object.entries(target).map(([key, value]) => [
        key,
        compute(value as DimensionValue),
      ]),
    ) as MappedSizeResult<T, V>;
  }
  return compute(target as DimensionValue) as MappedSizeResult<T, V>;
}

function resolveLeadingFloor(
  base: number,
  min: number,
  baseTracking?: DimensionValue,
): number {
  if (baseTracking === undefined) return min;
  const trackingDim = Dimension.from(baseTracking, 'em');
  if (trackingDim.unit && trackingDim.unit.toLowerCase() !== 'em') {
    throw new Error(
      `Leading baseTracking expects em units, got "${trackingDim.unit}"`,
    );
  }
  const positiveShift = Math.max(0, trackingDim.value);
  return Math.min(base, min + positiveShift);
}

export function resolveLeading<T extends SizeTarget>(
  target: T,
  optionsOrBase: number | LeadingOptions = {},
): MappedSizeResult<T, number> {
  const options =
    typeof optionsOrBase === 'number'
      ? { base: optionsOrBase }
      : (optionsOrBase ?? {});
  const base = options.base ?? DEFAULT_LEADING_BASE;
  const min = options.min ?? DEFAULT_LEADING_MIN;
  const floor = resolveLeadingFloor(base, min, options.baseTracking);

  return mapSizeTarget(target, (size) => {
    const ratio = sizeRatio(size, options.baseSize);
    const value = floor + (base - floor) / ratio;
    return new Dimension(value).toNumber();
  });
}

export function resolveTracking<T extends SizeTarget>(
  target: T,
  optionsOrBase: DimensionValue | TrackingOptions = {},
): MappedSizeResult<T, number | string> {
  const options =
    typeof optionsOrBase === 'number' ||
    typeof optionsOrBase === 'string' ||
    optionsOrBase instanceof Dimension
      ? { base: optionsOrBase }
      : (optionsOrBase ?? {});

  const baseDim = Dimension.from(options.base ?? DEFAULT_TRACKING_BASE, 'em');
  const slopeDim = Dimension.from(
    options.slope ?? DEFAULT_TRACKING_SLOPE,
    baseDim.unit || 'em',
  );
  if (
    baseDim.unit &&
    slopeDim.unit &&
    baseDim.unit.toLowerCase() !== slopeDim.unit.toLowerCase()
  ) {
    throw new Error(
      `Incompatible tracking units: "${baseDim.unit}" and "${slopeDim.unit}"`,
    );
  }
  const unit = baseDim.unit || slopeDim.unit || 'em';

  return mapSizeTarget(target, (size) => {
    const ratio = sizeRatio(size, options.baseSize);
    const value = baseDim.value - slopeDim.value * Math.log(ratio);
    return new Dimension(value, unit).toValue();
  });
}

export function leading<T extends SizeTarget = SizeTarget>(
  size: StyleValue<T>,
  options: StyleValue<number | LeadingOptions> = {},
): Rule<MappedSizeResult<T, number>, [T, number | LeadingOptions]> {
  return {
    args: [size, options],
    resolve: resolveLeading,
  };
}

export function tracking<T extends SizeTarget = SizeTarget>(
  size: StyleValue<T>,
  options: StyleValue<DimensionValue | TrackingOptions> = {},
): Rule<
  MappedSizeResult<T, number | string>,
  [T, DimensionValue | TrackingOptions]
> {
  return {
    args: [size, options],
    resolve: resolveTracking,
  };
}
