import { isInherit } from './rules/base';
import type { Ref } from './types';
import { deepMerge, isArray, isPlainObject, isRef, isRule } from './utils';

function resolveRef(refStr: Ref, currentPath: string): string {
  const clean = refStr.slice(1);
  if (clean.startsWith('.')) {
    const theme = currentPath.split('.')[1];
    return `$.${theme}${clean}`;
  }
  return `$.${clean}`;
}

export function compose(
  config: Record<string, unknown> = {},
): Record<string, unknown> {
  const cache = new Map<string, unknown>();
  const visiting = new Set<string>();

  const expandAt = (path: string): unknown => {
    if (cache.has(path)) return cache.get(path);
    if (visiting.has(path)) {
      throw new Error(`Circular inherit detected at "${path}"`);
    }

    const parts = path.slice(2).split('.');
    let current: unknown = config;
    let walked = '$';

    for (const part of parts) {
      if (isInherit(current)) {
        current = expandAt(walked);
      }
      if (
        (isPlainObject(current) || isArray(current)) &&
        part in current
      ) {
        current = (current as Record<string, unknown>)[part];
        walked = `${walked}.${part}`;
      } else {
        throw new Error(`Missing inherit target "${path}"`);
      }
    }

    visiting.add(path);
    const expanded = expandNode(current, path);
    visiting.delete(path);
    cache.set(path, expanded);
    return expanded;
  };

  const expandNode = (node: unknown, currentPath: string): unknown => {
    if (isInherit(node)) {
      const [target] = node.args as [Ref | Record<string, unknown>];
      const base = isRef(target)
        ? expandAt(resolveRef(target, currentPath))
        : expandNode(target, `${currentPath}.@target`);

      if (!isPlainObject(base)) {
        throw new Error(`Inherit target at "${currentPath}" must be an object`);
      }

      const overrides = node.children
        ? (expandNode(node.children, currentPath) as Record<string, unknown>)
        : {};

      return deepMerge(base, overrides);
    }

    if (isPlainObject(node)) {
      const out: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(node)) {
        out[key] = expandNode(value, `${currentPath}.${key}`);
      }
      return out;
    }

    if (isArray(node)) {
      return node.map((item, i) => expandNode(item, `${currentPath}.${i}`));
    }

    if (isRule(node)) {
      return {
        ...node,
        args: expandNode(node.args, `${currentPath}.@args`) as typeof node.args,
        ...(node.children !== undefined
          ? {
              children: expandNode(
                node.children,
                currentPath,
              ) as typeof node.children,
            }
          : {}),
      };
    }

    return node;
  };

  return expandNode(config, '$') as Record<string, unknown>;
}
