import type { Ref, Relationship } from './types';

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
    isRelationship(value)
  ) {
    return false;
  }

  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
