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
