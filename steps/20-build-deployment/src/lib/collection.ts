import type { Identifiable } from '@/types/domain'

/**
 * A generic, immutable collection of objects with an ID.
 *
 * `<T extends Identifiable>` is a *constraint*: T may be anything as long as
 * it has an `id: string`. That's exactly why `byId()` below may access
 * `item.id` - without the constraint the compiler wouldn't know the field
 * exists.
 *
 * The class is deliberately immutable: every filter/sort operation returns a
 * *new* collection. That rules out a whole class of bugs where shared arrays
 * get changed under each other's feet.
 */
export class Collection<T extends Identifiable> implements Iterable<T> {
  readonly #items: readonly T[]
  readonly #byId: ReadonlyMap<string, T>

  constructor(items: readonly T[]) {
    this.#items = items
    this.#byId = new Map(items.map((item) => [item.id, item]))
  }

  get size(): number {
    return this.#items.length
  }

  /** All elements as an array - e.g. for `v-for`. */
  all(): readonly T[] {
    return this.#items
  }

  /** Lookup in O(1) through the internal map. `undefined` if the ID doesn't exist. */
  byId(id: string): T | undefined {
    return this.#byId.get(id)
  }

  /**
   * Like `byId`, but throws instead of returning `undefined`.
   * Use it where a missing ID would be a programming error - then the calling
   * code doesn't have to check for `undefined`.
   */
  require(id: string): T {
    const item = this.#byId.get(id)
    if (item === undefined) {
      throw new Error(`No entry with the ID "${id}".`)
    }
    return item
  }

  has(id: string): boolean {
    return this.#byId.has(id)
  }

  find(predicate: (item: T) => boolean): T | undefined {
    return this.#items.find(predicate)
  }

  filter(predicate: (item: T) => boolean): Collection<T> {
    return new Collection(this.#items.filter(predicate))
  }

  /**
   * `map` deliberately returns an array, NOT a collection: the result (e.g.
   * an array of strings) generally has no `id` field any more and would break
   * the constraint. `<R>` is a second, independent type parameter - this time
   * on the method only, not on the class.
   */
  map<R>(fn: (item: T, index: number) => R): R[] {
    return this.#items.map(fn)
  }

  /** Stable sort by a derived key. */
  sortBy(select: (item: T) => string | number): Collection<T> {
    const sorted = [...this.#items].sort((a, b) => {
      const left = select(a)
      const right = select(b)
      if (typeof left === 'string' && typeof right === 'string') {
        return left.localeCompare(right, 'en')
      }
      return Number(left) - Number(right)
    })
    return new Collection(sorted)
  }

  /** Makes `for (const x of collection)` and `[...collection]` possible. */
  [Symbol.iterator](): Iterator<T> {
    return this.#items[Symbol.iterator]()
  }
}
