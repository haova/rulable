import type { Rule, StyleValue } from '../types.ts';
import { type SnapSteps, Value } from '../value.ts';

const DIMENSION_PATTERN = /^(-?\d+(?:\.\d+)?)([a-z%]*)$/i;

export type DimensionValue = number | string | Dimension;

export interface DimensionOptions {
  unit?: string;
  snap?: number;
}

export class Dimension extends Value {
  readonly value: number;
  readonly unit: string;

  constructor(value: number, unit = '') {
    super();
    if (!Number.isFinite(value)) {
      throw new Error(`Invalid dimension value: ${value}`);
    }
    this.value = value;
    this.unit = unit;
  }

  static from(input: DimensionValue, defaultUnit = ''): Dimension {
    if (input instanceof Dimension) {
      return defaultUnit && !input.unit
        ? new Dimension(input.value, defaultUnit)
        : input;
    }

    if (typeof input === 'number') {
      return new Dimension(input, defaultUnit);
    }

    const match = DIMENSION_PATTERN.exec(input.trim());
    if (!match) {
      throw new Error(`Invalid dimension: "${input}"`);
    }

    return new Dimension(Number(match[1]), match[2] || defaultUnit);
  }

  withValue(value: number): Dimension {
    return new Dimension(value, this.unit);
  }

  add(delta: number): Dimension {
    return new Dimension(this.value + delta, this.unit);
  }

  scale(factor: number): Dimension {
    return new Dimension(this.value * factor, this.unit);
  }

  snap(step: number): Dimension {
    if (!Number.isFinite(step) || step <= 0) {
      throw new Error(`Invalid snap step: ${step}`);
    }
    return new Dimension(Math.round(this.value / step) * step, this.unit);
  }

  toNumber(precision = 6): number {
    const rounded = Number(this.value.toFixed(precision));
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  toValue(precision = 6): number | string {
    const num = this.toNumber(precision);
    return this.unit ? `${num}${this.unit}` : num;
  }

  format(snapSteps?: SnapSteps): string {
    if (snapSteps && snapSteps.size > 0 && this.unit) {
      const step = snapSteps.get(this.unit.toLowerCase());
      if (step !== undefined) {
        return this.snap(step).toString(6, true);
      }
    }
    return this.toString();
  }

  toString(precision = 4, zeroUnit = false): string {
    const num = this.toNumber(precision);
    if (num === 0 && !zeroUnit) {
      return '0';
    }
    return this.unit ? `${num}${this.unit}` : String(num);
  }
}

export function resolveDimension(
  input: DimensionValue,
  unitOrOptions?: string | DimensionOptions,
): Dimension {
  const options =
    typeof unitOrOptions === 'string'
      ? { unit: unitOrOptions }
      : (unitOrOptions ?? {});

  const dim = Dimension.from(input, options.unit ?? '');
  return options.snap !== undefined ? dim.snap(options.snap) : dim;
}

export function dimension(
  anchor: StyleValue<DimensionValue>,
  unitOrOptions?: StyleValue<string | DimensionOptions | undefined>,
): Rule<Dimension, [DimensionValue, (string | DimensionOptions | undefined)?]> {
  return {
    args: [anchor, unitOrOptions],
    resolve: resolveDimension,
  };
}
