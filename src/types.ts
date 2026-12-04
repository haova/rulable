export type Ref = `$${string}`;

export type ResolvableArgs<A extends unknown[]> = {
  [K in keyof A]: A[K] | Ref;
};

export interface Relationship<T = unknown, A extends unknown[] = any[]> {
  readonly args: ResolvableArgs<A>;
  readonly resolve: (...args: A) => T;
  readonly children?: Record<string, unknown>;
}

export type StyleValue<T = unknown> = T | Ref | Relationship<T>;
