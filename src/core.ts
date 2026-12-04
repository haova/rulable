import { resolve } from './resolve';

export function createStyle(
  options: Record<string, unknown> = {},
): Record<string, unknown> {
  return resolve(options);
}
