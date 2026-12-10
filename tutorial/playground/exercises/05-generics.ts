/**
 * Exercise 5 — Generics
 *
 * Generics are parameters for types. Where you write `$1` in Bash, you write
 * `<T>` here — only it is filled in at compile time, not at runtime.
 */

export interface WithId {
  id: string
}

/**
 * Return the first element, or undefined.
 * The return type has to match the element type: first(['a']) is string|undefined.
 */
export function first<T>(values: readonly T[]): T | undefined {
  throw new Error('TODO: first')
}

/**
 * Group by a computed key.
 *   groupBy(subjects, (s) => s.semester)
 */
export function groupBy<T, K extends string | number>(
  values: readonly T[],
  key: (value: T) => K,
): Record<K, T[]> {
  throw new Error('TODO: groupBy')
}

/**
 * Return a new object that contains only the given fields.
 *   onlyFields({a:1,b:2,c:3}, ['a','c']) === {a:1, c:3}
 *
 * `K extends keyof T` means: the field names have to exist in T. A typo is
 * then a compile error.
 */
export function onlyFields<T extends object, K extends keyof T>(
  object: T,
  fields: readonly K[],
): Pick<T, K> {
  throw new Error('TODO: onlyFields')
}

/**
 * A generic class: a registry for everything with an `id`.
 * The constraint `T extends WithId` is the reason you may read `entry.id`
 * further down at all.
 */
export class Registry<T extends WithId> {
  constructor(entries: readonly T[]) {
    throw new Error('TODO: Registry.constructor')
  }

  get size(): number {
    throw new Error('TODO: Registry.size')
  }

  /** The entry with this ID, otherwise undefined. */
  get(id: string): T | undefined {
    throw new Error('TODO: Registry.get')
  }

  /** Like get, but throws for an unknown ID (the message must contain the ID). */
  require(id: string): T {
    throw new Error('TODO: Registry.require')
  }

  /** A new registry with the matching entries. This one stays unchanged. */
  filter(predicate: (entry: T) => boolean): Registry<T> {
    throw new Error('TODO: Registry.filter')
  }

  /** All entries as an array. */
  all(): readonly T[] {
    throw new Error('TODO: Registry.all')
  }
}
