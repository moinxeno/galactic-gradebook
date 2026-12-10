export function makeDoubler(): (x: number) => number {
  return (x) => x * 2
}

export function counter(start: number): () => number {
  // `value` lives on although counter() returned long ago: the returned
  // function keeps the variable alive (closure).
  let value = start
  return () => {
    value += 1
    return value
  }
}

export function mapIf<T>(
  values: readonly T[],
  when: (value: T) => boolean,
  fn: (value: T) => T,
): T[] {
  return values.map((value) => (when(value) ? fn(value) : value))
}

export class Course {
  constructor(public name: string) {}

  labels(): string[] {
    // Passing `this.format` as a value separates the function from its object:
    // a classic method only gets its `this` when it is CALLED, and map calls it
    // without a receiver - `this` is then undefined.
    //
    // The arrow function solves that because it has no `this` of its own: it
    // uses the one of the place where it is written. So the call this.format()
    // happens on the object again.
    //
    // An alternative with the same effect: [1].map(this.format.bind(this))
    return [1].map(() => this.format())
  }

  private format(): string {
    return `Course: ${this.name}`
  }
}
