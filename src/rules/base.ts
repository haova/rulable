import type { Rule, StyleValue } from '../types';
import { isArray, isPlainObject } from '../utils';
import { type UtilitySpec, Value, type ValueRole } from '../value';

function identity<T>(value: T): T {
  return value;
}

export function direct<T>(value: T): Rule<T, [T]> {
  return { args: [value], resolve: identity };
}

export function utility<T>(
  spec: UtilitySpec,
  target: StyleValue<T>,
  role: ValueRole = 'both',
): Rule<T, [T]> {
  const attach = (node: unknown): unknown => {
    if (isPlainObject(node)) {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) {
        out[k] = attach(v);
      }
      return out;
    }
    if (isArray(node)) {
      return node.map(attach);
    }
    if (node !== undefined && node !== null) {
      return Value.from(node).withMeta({ role, utility: spec });
    }
    return node;
  };

  return {
    args: [target],
    resolve: (resolved) => attach(resolved) as T,
  };
}
