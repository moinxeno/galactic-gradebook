export interface WithId {
  id: string
}

export function first<T>(values: readonly T[]): T | undefined {
  return values[0]
}

export function groupBy<T, K extends string | number>(
  values: readonly T[],
  key: (value: T) => K,
): Record<K, T[]> {
  return values.reduce(
    (acc, value) => {
      const k = key(value)
      // ??= only assigns if the value is null/undefined.
      acc[k] ??= []
      acc[k].push(value)
      return acc
    },
    {} as Record<K, T[]>,
  )
}

export function onlyFields<T extends object, K extends keyof T>(
  object: T,
  fields: readonly K[],
): Pick<T, K> {
  return Object.fromEntries(fields.map((field) => [field, object[field]])) as Pick<T, K>
}

export class Registry<T extends WithId> {
  // `#` makes the field really private - unlike TypeScript's `private`, which
  // only the compiler knows and which is gone at runtime.
  readonly #entries: readonly T[]
  readonly #index: ReadonlyMap<string, T>

  constructor(entries: readonly T[]) {
    this.#entries = entries
    this.#index = new Map(entries.map((entry) => [entry.id, entry]))
  }

  get size(): number {
    return this.#entries.length
  }

  get(id: string): T | undefined {
    return this.#index.get(id)
  }

  require(id: string): T {
    const match = this.#index.get(id)
    if (match === undefined) {
      throw new Error(`No entry with the ID "${id}".`)
    }
    return match
  }

  filter(predicate: (entry: T) => boolean): Registry<T> {
    return new Registry(this.#entries.filter(predicate))
  }

  all(): readonly T[] {
    return this.#entries
  }
}
