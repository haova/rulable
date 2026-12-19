import type { Value } from './value.ts';

export type Config = Record<string, Record<string, unknown>>;

export interface ResolveOptions {
  defaultTheme?: string;
}

export type Style = Record<string, Value>;

export type Theme = Record<string, Style>;

export type Ref = `$${string}`;

export type Container = Record<string, unknown> | unknown[];

export type StyleValue<T = unknown> = T | Ref | Rule<T>;

export type ResolvableArgs<A extends unknown[]> = {
  [K in keyof A]: StyleValue<A[K]>;
};

export interface Rule<
  T = unknown,
  A extends unknown[] = any[],
  C extends Container = Container,
> {
  readonly args: ResolvableArgs<A>;
  readonly children?: C;
  readonly resolve: (...args: [...A, C?]) => T;
}
