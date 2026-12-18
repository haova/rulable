import type { Value } from './value';

export type StyleLeaf = Value;

export interface StyleGroup {
  [key: string]: StyleNode;
}

export type StyleNode = StyleLeaf | StyleGroup | StyleNode[];

export type Style = Record<string, StyleGroup>;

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
