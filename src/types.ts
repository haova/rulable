export type Ref = `$${string}`;

export type Container = Record<string, unknown> | unknown[];

export type StyleValue<T = unknown> = T | Ref | Relationship<T>;

export type ResolvableArgs<A extends unknown[]> = {
  [K in keyof A]: StyleValue<A[K]>;
};

export interface Relationship<
  T = unknown,
  A extends unknown[] = any[],
  C extends Container = Container,
> {
  readonly args: ResolvableArgs<A>;
  readonly children?: C;
  readonly resolve: (...args: [...A, C?]) => T;
}
