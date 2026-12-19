import type { Ref, Rule } from '../types.ts';
import { Value } from '../value.ts';

export type ListValue = readonly unknown[] | List;

export class List extends Value {
  readonly items: readonly unknown[];
  readonly separator: string;

  constructor(items: readonly unknown[], separator = ', ') {
    super();
    this.items = [...items];
    this.separator = separator;
  }

  static from(input: unknown, separator = ', '): List {
    if (input instanceof List) {
      return separator === input.separator
        ? input
        : new List(input.items, separator);
    }

    if (Array.isArray(input)) {
      return new List(input, separator);
    }

    if (input === undefined || input === null) {
      return new List([], separator);
    }

    return new List([input], separator);
  }

  toString(): string {
    return this.items
      .filter((item) => item !== undefined && item !== null)
      .map(String)
      .join(this.separator);
  }
}

export function resolveList(items: ListValue, separator = ', '): List {
  return List.from(items, separator);
}

export function list(
  anchor: ListValue | Ref,
  separator: string | Ref = ', ',
): Rule<List, [ListValue, string]> {
  return {
    args: [anchor, separator],
    resolve: resolveList,
  };
}
