import type { Container, Ref, Rule } from './types';
import { direct } from './rules';
import { isArray, isPlainObject, isRef, isRule } from './utils';

export interface BreakdownEntry {
  path: string;
  rule: Rule;
  deps: string[];
}

function resolveRef(refStr: Ref, currentPath: string): string {
  const clean = refStr.slice(1);
  if (clean.startsWith('.')) {
    const theme = currentPath.split('.')[1];
    return `$.${theme}${clean}`;
  }
  return `$.${clean}`;
}

export function breakdown(parent: string, input: Container): BreakdownEntry[] {
  const keys = isArray(input) ? Array.from(input.keys()) : Object.keys(input);
  const values: BreakdownEntry[] = [];

  for (const key of keys) {
    const value = (input as Record<string | number, unknown>)[key];
    const path = `${parent}.${key}`;

    if (isPlainObject(value) || isArray(value)) {
      const children = breakdown(path, value);
      values.push(
        { path, rule: direct(value), deps: children.map((c) => c.path) },
        ...children,
      );
    } else if (isRule(value)) {
      const args = breakdown(`${path}.@args`, value.args);
      const children = value.children ? breakdown(path, value.children) : [];
      values.push(
        {
          path,
          rule: value,
          deps: [...args.map((a) => a.path), ...children.map((c) => c.path)],
        },
        ...args,
        ...children,
      );
    } else {
      values.push({
        path,
        rule: direct(value),
        deps: isRef(value) ? [resolveRef(value, path)] : [],
      });
    }
  }

  return values;
}

export function sort(entries: BreakdownEntry[]): BreakdownEntry[] {
  const map = new Map(entries.map((entry) => [entry.path, entry]));
  const result: BreakdownEntry[] = [];
  const seen = new Set<string>();
  const visiting = new Set<string>();

  const visit = (path: string) => {
    if (seen.has(path)) return;
    if (visiting.has(path)) {
      throw new Error(`Circular reference detected at "${path}"`);
    }

    const entry = map.get(path);
    if (!entry) {
      throw new Error(`Missing reference "${path}"`);
    }

    visiting.add(path);
    for (const dep of entry.deps) {
      visit(dep);
    }
    visiting.delete(path);
    seen.add(path);
    result.push(entry);
  };

  for (const entry of entries) {
    visit(entry.path);
  }

  return result;
}

function buildContainer(
  prefix: string,
  shape: Container,
  resolved: Map<string, unknown>,
): Container {
  if (isArray(shape)) {
    return shape.map((_, i) => resolved.get(`${prefix}.${i}`));
  }
  return Object.fromEntries(
    Object.keys(shape).map((k) => [k, resolved.get(`${prefix}.${k}`)]),
  );
}

export function resolve(
  input: Record<string, unknown>,
): Record<string, unknown> {
  const entries = sort(breakdown('$', input));
  const resolved = new Map<string, unknown>();

  for (const { path, rule, deps } of entries) {
    const args = rule.args.map((arg, i) => {
      const argPath = `${path}.@args.${i}`;
      if (resolved.has(argPath)) return resolved.get(argPath);
      return isRef(arg) ? resolved.get(deps[0]) : arg;
    });

    if (
      rule.children === undefined &&
      rule.args.length === 1 &&
      !resolved.has(`${path}.@args.0`) &&
      (isPlainObject(rule.args[0]) || isArray(rule.args[0]))
    ) {
      resolved.set(path, buildContainer(path, rule.args[0], resolved));
      continue;
    }

    const value =
      rule.children !== undefined
        ? rule.resolve(...args, buildContainer(path, rule.children, resolved))
        : rule.resolve(...args);

    resolved.set(path, value);
  }

  return buildContainer('$', input, resolved) as Record<string, unknown>;
}
