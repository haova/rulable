import type { Container, Ref, ResolveOptions, Rule, Style, Theme } from './types.ts';
import { direct } from './rules/index.ts';
import { deepMerge, isArray, isPlainObject, isRef, isRule } from './utils.ts';
import { Value } from './value.ts';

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

function inheritDefaultTheme(
  config: Record<string, unknown>,
  defaultTheme = 'light',
): Record<string, Record<string, unknown>> {
  const base = config[defaultTheme];
  const baseEntries = isPlainObject(base) ? base : undefined;
  const out: Record<string, Record<string, unknown>> = {};

  for (const [theme, entries] of Object.entries(config)) {
    if (entries === undefined || entries === null) continue;
    if (!isPlainObject(entries)) {
      throw new Error(`Theme "${theme}" must be an object`);
    }
    out[theme] =
      baseEntries && theme !== defaultTheme
        ? deepMerge(baseEntries, entries)
        : { ...entries };
  }

  return out;
}

function flattenStyle(prefix: string, value: unknown, out: Style): void {
  if (value instanceof Value) {
    out[prefix] = value;
    return;
  }
  if (isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const item = value[i];
      if (item !== undefined && item !== null) {
        flattenStyle(`${prefix}.${i}`, item, out);
      }
    }
    return;
  }
  if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined && v !== null) {
        flattenStyle(`${prefix}.${k}`, v, out);
      }
    }
    return;
  }
  if (value !== undefined && value !== null) {
    out[prefix] = Value.from(value);
  }
}

export function resolve(
  input: Record<string, unknown>,
  options: ResolveOptions = {},
): Theme {
  const merged = inheritDefaultTheme(input, options.defaultTheme);
  const entries = sort(breakdown('$', merged));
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

  const theme: Theme = {};
  for (const [themeName, themeEntries] of Object.entries(merged)) {
    const style: Style = {};
    for (const key of Object.keys(themeEntries)) {
      flattenStyle(key, resolved.get(`$.${themeName}.${key}`), style);
    }
    theme[themeName] = style;
  }

  return theme;
}
