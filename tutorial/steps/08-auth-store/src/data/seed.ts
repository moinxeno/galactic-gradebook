import type { Grade, GradeBook, User } from '@/types/domain'
import { fullName, toUsername } from '@/lib/strings'
import { LECTURERS } from './lecturers'
import { STUDENTS } from './students'
import { SUBJECTS } from './subjects'

/** Alphabetical by last name. The prefilled grades below follow this order. */
export const students = [...STUDENTS].sort((a, b) => a.lastName.localeCompare(b.lastName, 'en'))

/**
 * By semester, and within a semester by number. One sort key instead of a
 * two-step comparator: the semester dominates, because its contribution
 * (x 1000) is always larger than anything the number can add.
 */
export const subjects = [...SUBJECTS].sort((a, b) => sortKey(a) - sortKey(b))

function sortKey(subject: { semester: number; id: string }): number {
  return subject.semester * 1000 + Number(subject.id.slice(1))
}

export const lecturers = [...LECTURERS]

/** Everyone in one list - sign-in searches here. */
export const users: readonly User[] = [...LECTURERS, ...STUDENTS]

/** A selectable account on the sign-in screen. */
export interface AccessEntry {
  readonly id: string
  /** "Ahsoka Tano" - the name, nothing else. */
  readonly name: string
  /** The username that gets filled in. NOT the same as `name`. */
  readonly login: string
  readonly isLecturer: boolean
}

/**
 * Every account: the instructor first, then the trainees alphabetically.
 *
 * Deliberately returns **raw data**, not a finished display string. Something
 * like "Yoda (Grand Master)" depends on the language and belongs in the view.
 * That keeps this function pure and testable without a component or store.
 */
export function accessEntries(): AccessEntry[] {
  return [...lecturers, ...students].map((person) => ({
    id: person.id,
    name: fullName(person),
    login: toUsername(person.lastName),
    isLecturer: person.role === 'lecturer',
  }))
}

/** Two subjects are fully graded, four still empty - otherwise there's nothing to see. */
const PREFILLED: Partial<Record<string, readonly Grade[]>> = {
  f01: [2, 3, 1, 2, 4, 2, 3, 1, 3, 2],
  f04: [3, 2, 2, 4, 3, 1, 2, 3, 5, 3],
}

/**
 * Builds the grade matrix.
 *
 * A function, not a constant: every call returns a fresh object. Were it an
 * exported constant, a store and the tests would later share the same
 * reference, and one test would influence the next.
 */
export function createGradeBook(): GradeBook {
  const book: GradeBook = {}

  for (const subject of subjects) {
    const prefilled = PREFILLED[subject.id]
    const row: Record<string, Grade | null> = {}

    students.forEach((student, index) => {
      row[student.id] = prefilled?.[index] ?? null
    })

    book[subject.id] = row
  }

  return book
}
