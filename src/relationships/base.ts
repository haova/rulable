import type { Ref, Relationship } from '../types';
import { isPlainObject } from '../utils';

function identity<T>(value: T): T {
  return value;
}

function deepMerge(
  base: Record<string, unknown>,
  override: Record<string, unknown>,
): Record<string, unknown> {
  const output: Record<string, unknown> = { ...base };

  for (const [key, value] of Object.entries(override)) {
    const prev = output[key];
    output[key] =
      isPlainObject(prev) && isPlainObject(value)
        ? deepMerge(prev, value)
        : value;
  }

  return output;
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
): Relationship<T, [T], Record<string, unknown>> {
  return {
    args: [target],
    children,
    resolve: (base, overrides = {}) => deepMerge(base, overrides) as T,
  };
}
