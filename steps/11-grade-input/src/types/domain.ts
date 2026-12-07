/**
 * The application's domain model.
 *
 * Deliberately free of Vue: only types here, no reactivity. That keeps the
 * domain testable without a framework - and you could swap in a real backend
 * later without touching the views.
 */

/** There are exactly two roles. A union, not a string - a typo fails at compile time. */
export type Role = 'lecturer' | 'student'

/** Anything with a stable ID. */
export interface Identifiable {
  readonly id: string
}

/**
 * The complete range of a grade lives in the type system, not in if-cascades.
 * `const g: Grade = 6` is a compile error.
 */
export type Grade = 1 | 2 | 3 | 4 | 5

/** All valid grades as a runtime value - for loops and charts. */
export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]

export interface Person extends Identifiable {
  readonly firstName: string
  readonly lastName: string
}

export interface Student extends Person {
  readonly role: 'student'
  readonly matriculationNumber: string
}

export interface Lecturer extends Person {
  readonly role: 'lecturer'
  readonly academicTitle: string
}

/**
 * Discriminated union: the shared field `role` with literal types lets
 * TypeScript narrow to `Student` after `if (user.role === 'student')`.
 */
export type User = Student | Lecturer

export interface Subject extends Identifiable {
  readonly name: string
  /** An identifier like a module number. */
  readonly shortName: string
  readonly semester: number
  readonly ects: number
}

export type SubjectId = string
export type StudentId = string

/**
 * The grade matrix: subject -> trainee -> grade.
 *
 * `null` means "not assessed yet". Deliberately not `undefined` (that would be
 * indistinguishable from "key missing") and deliberately not `0` (that would be
 * a value you can accidentally do arithmetic with).
 */
export type GradeBook = Record<SubjectId, Record<StudentId, Grade | null>>

/** Type guard: narrows `User` to `Student`. */
export function isStudent(user: User): user is Student {
  return user.role === 'student'
}

/** Type guard: narrows `User` to `Lecturer`. */
export function isLecturer(user: User): user is Lecturer {
  return user.role === 'lecturer'
}
