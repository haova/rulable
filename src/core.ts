import { resolve } from './resolve';
import type { ResolveOptions, Theme } from './types';

export function createStyle(
  config: Record<string, unknown> = {},
  options: ResolveOptions = {},
): Theme {
  return resolve(config, options);
}
