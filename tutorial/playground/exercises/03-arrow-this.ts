/**
 * Exercise 3 — Functions, arrow functions and `this`
 */

/** A function as a value. Return a function that doubles. */
export function makeDoubler(): (x: number) => number {
  throw new Error('TODO: makeDoubler')
}

/**
 * Closure: return a function that counts up by 1 on every call and returns the
 * new value. It starts at `start`.
 *   const next = counter(10); next() === 11; next() === 12
 */
export function counter(start: number): () => number {
  throw new Error('TODO: counter')
}

/**
 * Higher-order function: apply `fn` to every element, but only if `when`
 * returns true for it. Otherwise the element stays as it is.
 */
export function mapIf<T>(
  values: readonly T[],
  when: (value: T) => boolean,
  fn: (value: T) => T,
): T[] {
  throw new Error('TODO: mapIf')
}

/**
 * This class is broken: `labels()` should return `["Course: <name>"]`, but
 * throws "Cannot read properties of undefined" at runtime.
 *
 * The compiler doesn't complain — that's the point. Read the section on `this`
 * in the concept page "Functions, modules, async" and repair `labels()`. The
 * public signature and `format` stay as they are.
 */
export class Course {
  constructor(public name: string) {}

  labels(): string[] {
    // This line is the bug: the METHOD is passed on as a value here.
    return [1].map(this.format)
  }

  private format(): string {
    return `Course: ${this.name}`
  }
}
