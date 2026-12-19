import { resolve } from './resolve.ts';
import type { ResolveOptions, Theme } from './types.ts';

export function createStyle(
  config: Record<string, unknown> = {},
  options: ResolveOptions = {},
): Theme {
  return resolve(config, options);
}
