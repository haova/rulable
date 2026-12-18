export type SnapSteps = Map<string, number>;

export type ValueRole = 'token' | 'utility' | 'both';

export type UtilityProps = string | readonly string[];
export type UtilitySpec = UtilityProps | Record<string, UtilityProps>;

export interface ValueMeta {
  role?: ValueRole;
  utility?: UtilitySpec;
}

export function applySnapToString(value: string, steps: SnapSteps): string {
  if (steps.size === 0 || value.startsWith('url(')) {
    return value;
  }

  return value.replace(
    /(?<![\w.-])(-?\d+(?:\.\d+)?)([a-z%]+)(?![\w-])/gi,
    (full, numStr: string, unit: string) => {
      const step = steps.get(unit.toLowerCase());
      if (step === undefined) return full;

      const snapped = Math.round(Number(numStr) / step) * step;
      const rounded = Number(snapped.toFixed(6));
      return `${Object.is(rounded, -0) ? 0 : rounded}${unit}`;
    },
  );
}

export abstract class Value {
  role: ValueRole = 'token';
  utility?: UtilitySpec;

  abstract toString(): string;

  format(snapSteps?: SnapSteps): string {
    const str = this.toString();
    return snapSteps && snapSteps.size > 0
      ? applySnapToString(str, snapSteps)
      : str;
  }

  withMeta(meta: ValueMeta): this {
    if (meta.role !== undefined) this.role = meta.role;
    if (meta.utility !== undefined) this.utility = meta.utility;
    return this;
  }

  static from(input: unknown): Value {
    if (input instanceof Value) return input;
    return new ScalarValue(input);
  }
}

export class ScalarValue extends Value {
  readonly raw: unknown;

  constructor(raw: unknown) {
    super();
    this.raw = raw;
  }

  toString(): string {
    return String(this.raw);
  }
}
