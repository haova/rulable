import type { Ref, Rule } from './types.ts';

export function isRef(value: unknown): value is Ref {
  return typeof value === 'string' && value.startsWith('$');
}

export function isRule(value: unknown): value is Rule {
  return (
    typeof value === 'object' &&
    value !== null &&
    'resolve' in value &&
    typeof (value as Rule).resolve === 'function' &&
    'args' in value &&
    Array.isArray((value as Rule).args)
  );
}

export function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    isRule(value)
  ) {
    return false;
  }

  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function deepMerge(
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

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
