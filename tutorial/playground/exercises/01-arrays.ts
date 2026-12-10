/**
 * Exercise 1 — Arrays
 *
 * Read the concept page "JavaScript fundamentals" first. Then replace every
 * `throw` with a solution. Check with:  npm test
 *
 * One rule for this file: no `for` loop. Use map / filter / reduce / find /
 * some / every / sort. Not out of principle, but because you will meet these
 * methods again in every Vue template and every `computed`.
 */

export type Grade = 1 | 2 | 3 | 4 | 5

export interface Student {
  name: string
  grades: Grade[]
}

/** Return only the grades that are 3 or better (smaller is better). */
export function goodGrades(grades: readonly Grade[]): Grade[] {
  throw new Error('TODO: goodGrades')
}

/** Turn every grade into its text: 1 -> "very good", ... 5 -> "insufficient". */
export function asText(grades: readonly Grade[]): string[] {
  throw new Error('TODO: asText')
}

/** Sum of all grades. 0 for an empty array. */
export function sum(grades: readonly Grade[]): number {
  throw new Error('TODO: sum')
}

/** Average. null for an empty array (not NaN!). */
export function average(grades: readonly Grade[]): number | null {
  throw new Error('TODO: average')
}

/** First student with the given name, otherwise undefined. */
export function findStudent(all: readonly Student[], name: string): Student | undefined {
  throw new Error('TODO: findStudent')
}

/** Does at least one person have a 5? */
export function hasFailures(all: readonly Student[]): boolean {
  throw new Error('TODO: hasFailures')
}

/**
 * Sort by average, best first.
 * CAREFUL: `sort` changes the array it is called on.
 * The input array must stay unchanged.
 */
export function sortByAverage(all: readonly Student[]): Student[] {
  throw new Error('TODO: sortByAverage')
}

/**
 * Count how often each grade occurs.
 * Result: { 1: 2, 2: 0, 3: 1, 4: 0, 5: 0 } — always all five keys.
 */
export function distribution(grades: readonly Grade[]): Record<Grade, number> {
  throw new Error('TODO: distribution')
}

/**
 * All grades of all students in one flat array.
 * Hint: look at `flatMap`.
 */
export function allGrades(all: readonly Student[]): Grade[] {
  throw new Error('TODO: allGrades')
}
