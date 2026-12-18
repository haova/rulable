import { compose } from './compose';
import { resolve } from './resolve';
import type { Style } from './types';
import { isArray, isPlainObject } from './utils';
import { Value } from './value';

function normalizeNode(node: unknown): unknown {
  if (node instanceof Value) return node;
  if (isPlainObject(node)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) {
      if (v !== undefined && v !== null) {
        out[k] = normalizeNode(v);
      }
    }
    return out;
  }
  if (isArray(node)) {
    return node.map((item) =>
      item === undefined || item === null ? item : normalizeNode(item),
    );
  }
  if (node === undefined || node === null) return node;
  return Value.from(node);
}

export function createStyle(options: Record<string, unknown> = {}): Style {
  return normalizeNode(resolve(compose(options))) as Style;
}
