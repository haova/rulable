import type { Ref, Relationship } from './types';
import { direct, isRef, isRelationship, ref } from './relationship';

const MISSING = Symbol('missing');

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !isRelationship(value)
  );
}

function getByPath(source: Record<string, unknown>, path: string): unknown {
  let current: unknown = source;

  for (const key of path.split('.')) {
    if (isRelationship(current)) {
      if (!current.children || !(key in current.children)) return MISSING;
      current = current.children[key];
    } else if (typeof current === 'object' && current !== null) {
      if (!(key in current)) return MISSING;
      current = (current as Record<string, unknown>)[key];
    } else {
      return MISSING;
    }
  }

  return current;
}

function setByPath(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
) {
  const keys = path.split('.');
  let current = target;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!isPlainObject(current[key])) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }

  current[keys[keys.length - 1]] = value;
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

function resolveRefPath(refStr: Ref, currentPath: string): string {
  const clean = refStr.slice(1);
  return clean.startsWith('.') ? `${currentPath.split('.')[0]}${clean}` : clean;
}

function childPaths(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.keys(obj).map((key) => (prefix ? `${prefix}.${key}` : key));
}

export function collect(input: Record<string, unknown>) {
  const stack: string[] = [];
  const tree: [string, Relationship][] = [];
  const seen = new Set<string>();
  const visiting = new Set<string>();

  const pushKeys = (paths: string[], parent?: string) => {
    let pushed = false;

    for (let i = paths.length - 1; i >= 0; i--) {
      const target = paths[i];
      if (target === parent || visiting.has(target)) {
        throw new Error(`Circular reference detected at "${target}"`);
      }
      if (!seen.has(target)) {
        stack.push(target);
        pushed = true;
      }
    }

    if (pushed && parent) {
      visiting.add(parent);
    }

    return pushed;
  };

  pushKeys(childPaths(input));

  while (stack.length > 0) {
    const path = stack[stack.length - 1];

    if (visiting.has(path)) {
      visiting.delete(path);
      stack.pop();
      const value = getByPath(input, path);
      tree.push([path, isRef(value) ? ref(value) : (value as Relationship)]);
      continue;
    }

    if (seen.has(path)) {
      stack.pop();
      continue;
    }
    seen.add(path);

    const value = getByPath(input, path);
    if (value === MISSING) {
      throw new Error(`Missing reference "${path}"`);
    }

    if (isPlainObject(value)) {
      stack.pop();
      pushKeys(childPaths(value, path));
    } else if (isRelationship(value)) {
      const deps = [
        ...value.args.filter(isRef).map((arg) => resolveRefPath(arg, path)),
        ...(value.children ? childPaths(value.children, path) : []),
      ];

      if (!pushKeys(deps, path)) {
        stack.pop();
        tree.push([path, value]);
      }
    } else if (isRef(value)) {
      if (!pushKeys([resolveRefPath(value, path)], path)) {
        stack.pop();
        tree.push([path, ref(value)]);
      }
    } else {
      stack.pop();
      tree.push([path, direct(value)]);
    }
  }

  return tree;
}

export function resolve(
  input: Record<string, unknown>,
): Record<string, unknown> {
  const tree = collect(input);
  const result: Record<string, unknown> = {};

  for (const [path, rel] of tree) {
    const args = rel.args.map((arg) => {
      if (!isRef(arg)) return arg;
      const target = resolveRefPath(arg, path);
      const resolved = getByPath(result, target);
      if (resolved === MISSING) {
        throw new Error(`Missing reference "${target}"`);
      }
      return resolved;
    });

    const value = rel.resolve(...args);

    if (rel.children && isPlainObject(value)) {
      const existing = getByPath(result, path);
      setByPath(
        result,
        path,
        isPlainObject(existing) ? deepMerge(value, existing) : { ...value },
      );
    } else {
      setByPath(result, path, value);
    }
  }

  return result;
}
