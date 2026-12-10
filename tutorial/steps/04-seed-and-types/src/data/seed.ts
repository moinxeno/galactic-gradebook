import type { Grade, GradeBook } from '@/types/domain'
import { STUDENTS } from './students'
import { SUBJECTS } from './subjects'

/** Alphabetical by last name. The prefilled grades below follow this order. */
export const students = [...STUDENTS].sort((a, b) => a.lastName.localeCompare(b.lastName, 'en'))

/** By semester. */
export const subjects = [...SUBJECTS].sort((a, b) => a.semester - b.semester)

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
