/**
 * The application's domain model.
 *
 * Deliberately free of Vue: only types here, no reactivity. That keeps the
 * domain testable without a framework - and you could swap in a real backend
 * later without touching the views.
 */

/** There are exactly two roles. A union, not a string - a typo fails at compile time. */
export type Role = 'lecturer' | 'student'

/**
 * Four training paths. A union instead of `string` here too: that forces every
 * mapping (color palette, crest, labels) to be complete, or the compiler
 * complains.
 */
export type AcademyId = 'jedi' | 'sith' | 'empire' | 'rebels'

/** Anything with a stable ID can go into a `Collection<T>` (see lib/collection.ts). */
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

/**
 * An academy is more than a label: it decides who sees whom.
 *
 * Everything worded is a data field here, not an `if` in a view. Adding an
 * academy means adding an entry - not touching a component.
 */
export interface Academy extends Identifiable {
  readonly id: AcademyId
  /** Full name, e.g. "Sith Academy, Korriban". */
  readonly name: string
  /** Short form for the navigation. */
  readonly shortName: string
  readonly motto: string
  /** What instructors are called here: "Grand Master", "Dark Lord", ... */
  readonly lecturerLabel: string
  /** Singular for trainees: "Padawan", "Acolyte", "Cadet", "Recruit". */
  readonly studentLabel: string
  readonly studentPlural: string
  /** What a subject is called here: "Path", "Teaching", "Course", "Class". */
  readonly subjectLabel: string
  /** Grade labels in the academy's tone. Complete, or it's a compile error. */
  readonly gradeLabels: Record<Grade, string>
}

export interface Person extends Identifiable {
  readonly firstName: string
  readonly lastName: string
  /** Ties the person to exactly one training path. */
  readonly academyId: AcademyId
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
  /** A subject belongs to exactly one academy - everything else follows from that. */
  readonly academyId: AcademyId
}

export type SubjectId = string
export type StudentId = string

/**
 * The grade matrix: subject -> trainee -> grade.
 *
 * Deliberately WITHOUT an academy level. The subject already determines the
 * academy, and a person belongs to exactly one - a third level of nesting
 * would be redundant and would have to be kept consistent on every change.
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
