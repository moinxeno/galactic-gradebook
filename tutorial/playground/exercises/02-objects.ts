/**
 * Exercise 2 — Objects
 *
 * Topics: reference semantics, destructuring, spread, optional chaining.
 * These are exactly the places where JavaScript behaves differently from what
 * you know from Python or Go.
 */

export interface Subject {
  id: string
  name: string
  ects: number
  lecturer?: { name: string; email?: string }
}

/**
 * Return a COPY with changed ECTS. The original must not change.
 * (This is exactly how Vue and Pinia treat state.)
 */
export function withEcts(subject: Subject, ects: number): Subject {
  throw new Error('TODO: withEcts')
}

/** Name of the lecturer, or "unassigned" if there is none. */
export function lecturerName(subject: Subject): string {
  throw new Error('TODO: lecturerName')
}

/** E-mail, or null. Careful: lecturer can be missing AND email can be missing. */
export function lecturerEmail(subject: Subject): string | null {
  throw new Error('TODO: lecturerEmail')
}

/**
 * Build a lookup table from a list: { [id]: Subject }.
 * Hint: Object.fromEntries.
 */
export function indexById(subjects: readonly Subject[]): Record<string, Subject> {
  throw new Error('TODO: indexById')
}

/**
 * Add up the ECTS per lecturer.
 * Subjects without a lecturer count as "unassigned".
 */
export function ectsPerLecturer(subjects: readonly Subject[]): Record<string, number> {
  throw new Error('TODO: ectsPerLecturer')
}

/**
 * Return the fields `id` and `name` as an object of their own — without the rest.
 * Hint: destructuring with rest.
 */
export function summary(subject: Subject): { id: string; name: string } {
  throw new Error('TODO: summary')
}

/**
 * true if both objects have the same values in id/name/ects.
 * Remember: `objectA === objectB` compares the reference, not the content.
 */
export function sameContent(a: Subject, b: Subject): boolean {
  throw new Error('TODO: sameContent')
}
