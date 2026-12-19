import type { RulableOptions } from './css.ts';
import * as builtinRules from './rules/index.ts';
import type { Config } from './types.ts';
import { deepMerge, isPlainObject } from './utils.ts';

export type ParsedBlock =
  | { kind: 'theme'; path: string[]; body: string }
  | { kind: 'options'; body: string };

export interface ParseResult {
  config: Config;
  options: RulableOptions;
}

const HEADER_RE = /@(theme|options)(?:\s+([^{\n;]+?))?\s*\{/y;

function skipIgnored(source: string, i: number): number {
  const ch = source[i];
  if (ch === '"' || ch === "'") {
    for (let j = i + 1; j < source.length; j += source[j] === '\\' ? 2 : 1) {
      if (source[j] === ch) return j + 1;
    }
    return source.length;
  }
  if (ch === '/' && source[i + 1] === '*') {
    const end = source.indexOf('*/', i + 2);
    return end === -1 ? source.length : end + 2;
  }
  if (
    ch === '/' &&
    source[i + 1] === '/' &&
    (i === 0 || /[\s;{}]/.test(source[i - 1]))
  ) {
    const end = source.indexOf('\n', i + 2);
    return end === -1 ? source.length : end + 1;
  }
  return -1;
}

function findMatching(source: string, open: number, closeChar: string): number {
  const openChar = source[open];
  let depth = 1;
  for (let i = open + 1; i < source.length; ) {
    const next = skipIgnored(source, i);
    if (next !== -1) {
      i = next;
      continue;
    }
    if (source[i] === openChar) depth++;
    else if (source[i] === closeChar && --depth === 0) return i;
    i++;
  }
  throw new Error(`Unclosed "${openChar}" in block`);
}

export function extractBlocks(css: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];

  for (let i = 0; i < css.length; ) {
    if (css[i] === '/' && css[i + 1] === '*') {
      const end = skipIgnored(css, i);
      const inner = css.slice(i + 2, end - 2);
      if (inner.includes('@theme') || inner.includes('@options')) {
        blocks.push(...extractBlocks(inner));
      }
      i = end;
      continue;
    }

    const next = skipIgnored(css, i);
    if (next !== -1) {
      i = next;
      continue;
    }

    HEADER_RE.lastIndex = i;
    const match = HEADER_RE.exec(css);
    if (match) {
      const kind = match[1] as 'theme' | 'options';
      const rawName = match[2]?.trim() ?? '';
      const open = HEADER_RE.lastIndex - 1;
      const close = findMatching(css, open, '}');
      const body = css.slice(open + 1, close).trim();

      if (kind === 'theme') {
        const path = rawName
          .split('.')
          .map((s) => s.trim())
          .filter(Boolean);
        if (path.length === 0) {
          throw new Error('Missing theme name in @theme block');
        }
        blocks.push({ kind: 'theme', path, body });
      } else {
        if (rawName) {
          throw new Error(`Unexpected name "${rawName}" in @options block`);
        }
        blocks.push({ kind: 'options', body });
      }

      i = close + 1;
      continue;
    }

    i++;
  }

  return blocks;
}

function mergeAtPath(
  root: Record<string, unknown>,
  path: string[],
  value: Record<string, unknown>,
): Record<string, unknown> {
  if (path.length === 0) return deepMerge(root, value);
  const [head, ...rest] = path;
  const prev = isPlainObject(root[head]) ? root[head] : {};
  return { ...root, [head]: mergeAtPath(prev, rest, value) };
}

function resolveScopePath(
  raw: string,
  scope: Record<string, unknown>,
): unknown {
  if (raw.startsWith('$')) return undefined;
  const parts = raw.split('.');
  if (!(parts[0] in scope)) return undefined;
  let cur: unknown = scope[parts[0]];
  for (let i = 1; i < parts.length; i++) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[parts[i]];
  }
  return cur;
}

function parseBody(
  src: string,
  scope: Record<string, unknown>,
): Record<string, unknown> {
  let i = 0;

  const skipWs = () => {
    while (i < src.length) {
      if (/\s/.test(src[i])) {
        i++;
        continue;
      }
      if (src[i] === '/' && (src[i + 1] === '*' || src[i + 1] === '/')) {
        i = skipIgnored(src, i);
        continue;
      }
      break;
    }
  };

  const readString = (): string => {
    const quote = src[i++];
    let out = '';
    while (i < src.length) {
      const ch = src[i++];
      if (ch === '\\' && i < src.length) {
        out += src[i++];
        continue;
      }
      if (ch === quote) return out;
      out += ch;
    }
    throw new Error('Unterminated string in @rulable block');
  };

  const readKey = (): string => {
    skipWs();
    if (src[i] === '"' || src[i] === "'") return readString();
    const start = i;
    while (i < src.length && !/[\s:{};,]/.test(src[i])) i++;
    if (i === start) throw new Error(`Expected key at position ${i}`);
    return src.slice(start, i);
  };

  const parseArray = (): unknown[] => {
    i++; // [
    const items: unknown[] = [];
    while (i < src.length) {
      skipWs();
      if (src[i] === ']') {
        i++;
        return items;
      }
      items.push(parseExpr());
      skipWs();
      if (src[i] === ',') i++;
    }
    throw new Error('Unclosed "[" in @rulable block');
  };

  const parseObject = (): Record<string, unknown> => {
    i++; // {
    const obj: Record<string, unknown> = {};
    while (i < src.length) {
      skipWs();
      if (src[i] === '}') {
        i++;
        return obj;
      }
      const key = readKey();
      skipWs();
      if (src[i] !== ':') {
        throw new Error(`Expected ":" after "${key}"`);
      }
      i++;
      obj[key] = parseExpr();
      skipWs();
      if (src[i] === ',' || src[i] === ';') i++;
    }
    throw new Error('Unclosed "{" in @rulable block');
  };

  const parseExpr = (): unknown => {
    skipWs();
    const ch = src[i];
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === '"' || ch === "'") return readString();

    const start = i;
    while (i < src.length && !/[,;)\]}]/.test(src[i])) {
      if (src[i] === '(') {
        const name = src.slice(start, i).trim();
        const fn = scope[name];
        if (typeof fn === 'function') {
          i++; // (
          const args: unknown[] = [];
          while (i < src.length) {
            skipWs();
            if (src[i] === ')') {
              i++;
              return (fn as (...a: unknown[]) => unknown)(...args);
            }
            args.push(parseExpr());
            skipWs();
            if (src[i] === ',') i++;
          }
          throw new Error(`Unclosed "(" in "${name}()"`);
        }
        i = findMatching(src, i, ')') + 1;
        continue;
      }
      if (src[i] === '"' || src[i] === "'") {
        i = skipIgnored(src, i);
        continue;
      }
      i++;
    }

    const raw = src.slice(start, i).trim();
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    if (raw === 'null') return null;
    if (/^-?\d+(?:\.\d+)?$/.test(raw)) return Number(raw);

    const scoped = resolveScopePath(raw, scope);
    return scoped !== undefined ? scoped : raw;
  };

  const parseBlock = (): Record<string, unknown> => {
    let out: Record<string, unknown> = {};
    while (i < src.length) {
      skipWs();
      if (i >= src.length || src[i] === '}') break;

      const key = readKey();
      skipWs();

      if (src[i] === '{') {
        i++;
        const nested = parseBlock();
        if (src[i] !== '}') throw new Error(`Expected "}" for "${key}"`);
        i++;
        out = mergeAtPath(out, [key], nested);
      } else if (src[i] === ':') {
        i++;
        out[key] = parseExpr();
        skipWs();
        if (src[i] === ';') i++;
      } else {
        throw new Error(`Expected "{" or ":" after "${key}"`);
      }
    }
    return out;
  };

  return parseBlock();
}

export function parse(
  css: string,
  customRules: Record<string, unknown> = {},
): ParseResult {
  const scope: Record<string, unknown> = { ...builtinRules, ...customRules };
  let config: Record<string, unknown> = {};
  let options: Record<string, unknown> = {};

  for (const block of extractBlocks(css)) {
    const parsed = parseBody(block.body, scope);
    if (block.kind === 'theme') {
      config = mergeAtPath(config, block.path, parsed);
    } else {
      options = deepMerge(options, parsed);
    }
  }

  return {
    config: config as Config,
    options: options as RulableOptions,
  };
}
