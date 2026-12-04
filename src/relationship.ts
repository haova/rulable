import type { Ref, Relationship } from './types';

function identity<T>(value: T): T {
  return value;
}

export function isRef(value: unknown): value is Ref {
  return typeof value === 'string' && value.startsWith('$');
}

export function isRelationship(value: unknown): value is Relationship {
  return (
    typeof value === 'object' &&
    value !== null &&
    'resolve' in value &&
    typeof (value as Relationship).resolve === 'function' &&
    'args' in value &&
    Array.isArray((value as Relationship).args)
  );
}

export function direct<T>(value: T): Relationship<T, [T]> {
  return { args: [value], resolve: identity };
}

export function ref<T = unknown>(target: Ref): Relationship<T, [T]> {
  return { args: [target], resolve: identity };
}

export function inherit<
  T extends Record<string, unknown> = Record<string, unknown>,
>(
  target: Ref | T,
  children: Record<string, unknown> = {},
): Relationship<T, [T]> {
  return { args: [target], resolve: identity, children };
}

function resolveScaleAt(base: number | string, delta: number, index: number) {
  const match =
    typeof base === 'string'
      ? /^(-?\d+(?:\.\d+)?)([a-z%]*)$/i.exec(base.trim())
      : null;
  const start = match ? Number(match[1]) : Number(base);
  const unit = match ? match[2] : '';
  const value = Number((start + index * delta).toFixed(6));
  return unit ? `${value}${unit}` : value;
}

export function resolveScale(
  base: number | string,
  delta: number,
  target: number | readonly string[],
): (number | string)[] | Record<string, number | string> {
  if (typeof target === 'number') {
    return Array.from({ length: target }, (_, i) =>
      resolveScaleAt(base, delta, i),
    );
  }
  return Object.fromEntries(
    target.map((key, i) => [key, resolveScaleAt(base, delta, i)]),
  );
}

export function scale(
  anchor: number | string | Ref,
  step: number | Ref,
  steps: number | readonly string[] | Ref,
): Relationship<
  (number | string)[] | Record<string, number | string>,
  [number | string, number, number | readonly string[]]
> {
  return {
    args: [anchor, step, steps],
    resolve: resolveScale,
    ...(Array.isArray(steps) && {
      children: Object.fromEntries(
        steps.map((key, i) => [
          key,
          {
            args: [anchor, step],
            resolve: (base: number | string, delta: number) =>
              resolveScaleAt(base, delta, i),
          },
        ]),
      ),
    }),
  };
}

function resolveRatioAt(base: number | string, factor: number, index: number) {
  const match =
    typeof base === 'string'
      ? /^(-?\d+(?:\.\d+)?)([a-z%]*)$/i.exec(base.trim())
      : null;
  const start = match ? Number(match[1]) : Number(base);
  const unit = match ? match[2] : '';
  const value = Number((start * factor ** index).toFixed(6));
  return unit ? `${value}${unit}` : value;
}

export function resolveRatio(
  base: number | string,
  factor: number,
  target: number | readonly string[],
): (number | string)[] | Record<string, number | string> {
  if (typeof target === 'number') {
    return Array.from({ length: target }, (_, i) =>
      resolveRatioAt(base, factor, i),
    );
  }
  return Object.fromEntries(
    target.map((key, i) => [key, resolveRatioAt(base, factor, i)]),
  );
}

export function ratio(
  anchor: number | string | Ref,
  factor: number | Ref,
  steps: number | readonly string[] | Ref,
): Relationship<
  (number | string)[] | Record<string, number | string>,
  [number | string, number, number | readonly string[]]
> {
  return {
    args: [anchor, factor, steps],
    resolve: resolveRatio,
    ...(Array.isArray(steps) && {
      children: Object.fromEntries(
        steps.map((key, i) => [
          key,
          {
            args: [anchor, factor],
            resolve: (base: number | string, factorValue: number) =>
              resolveRatioAt(base, factorValue, i),
          },
        ]),
      ),
    }),
  };
}
