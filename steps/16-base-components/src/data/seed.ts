import { Collection } from '@/lib/collection'
import type {
  Academy,
  AcademyId,
  Grade,
  GradeBook,
  Lecturer,
  Student,
  Subject,
  User,
} from '@/types/domain'
import { fullName, toUsername } from '@/lib/strings'
import { ACADEMIES } from './academies'
import { LECTURERS } from './lecturers'
import { STUDENTS } from './students'
import { SUBJECTS } from './subjects'

export const academies = new Collection<Academy>(ACADEMIES)
export const students = new Collection<Student>(STUDENTS)
export const lecturers = new Collection<Lecturer>(LECTURERS)
export const subjects = new Collection<Subject>(SUBJECTS)

/** Everyone in one collection - sign-in searches here, across academies. */
export const users = new Collection<User>([...LECTURERS, ...STUDENTS])

/**
 * The trainees of ONE academy, alphabetically.
 *
 * This is the app's central dividing line: whenever "every trainee" is needed
 * anywhere, it almost always means this function. `Collection.filter` returns
 * a new collection, the source data stays untouched.
 */
export function studentsOf(academyId: AcademyId): readonly Student[] {
  return students
    .filter((student) => student.academyId === academyId)
    .sortBy((student) => student.lastName)
    .all()
}

/**
 * The subjects of ONE academy, by semester and number. One sort key: the
 * semester dominates, because its contribution (x 1000) is always larger than
 * anything the number can add.
 */
export function subjectsOf(academyId: AcademyId): readonly Subject[] {
  return subjects
    .filter((subject) => subject.academyId === academyId)
    .sortBy((subject) => subject.semester * 1000 + Number(subject.id.slice(1)))
    .all()
}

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
 * Every account of one academy: the instructor first, then the trainees
 * alphabetically (`studentsOf` already sorts them).
 *
 * Deliberately returns **raw data**, not a finished display string. Something
 * like "Yoda (Grand Master)" depends on the language and belongs in the view.
 * That keeps this function pure and testable without a component or store.
 */
export function accessEntriesFor(academyId: AcademyId): AccessEntry[] {
  const lecturer = lecturers.find((person) => person.academyId === academyId)
  const people = [...(lecturer === undefined ? [] : [lecturer]), ...studentsOf(academyId)]

  return people.map((person) => ({
    id: person.id,
    name: fullName(person),
    login: toUsername(person.lastName),
    isLecturer: person.role === 'lecturer',
  }))
}

/**
 * Per academy two subjects are fully graded, four still empty. Every
 * instructor sees open work right away, every trainee a filled comparison.
 *
 * The order matches `studentsOf(...)`, i.e. alphabetical by last name.
 */
const PREFILLED: Partial<Record<string, readonly Grade[]>> = {
  // Jedi
  f01: [2, 3, 1, 2, 4, 2, 3, 1, 3, 2],
  f04: [3, 2, 2, 4, 3, 1, 2, 3, 5, 3],
  // Sith
  f07: [1, 4, 2, 3, 1, 5, 2, 3, 4, 2],
  f10: [3, 3, 5, 2, 4, 3, 1, 4, 3, 2],
  // Empire
  f13: [2, 1, 3, 2, 3, 4, 2, 1, 3, 2],
  f16: [3, 4, 2, 3, 5, 3, 4, 2, 3, 3],
  // Rebels
  f19: [1, 2, 3, 2, 1, 3, 2, 4, 2, 1],
  f22: [4, 3, 2, 3, 4, 2, 5, 3, 3, 4],
}

/**
 * Builds the grade matrix.
 *
 * The decisive point compared to the version without academies: a subject
 * gets **only the trainees of its own academy**. A Padawan never even shows up
 * in an Imperial subject - the separation is a property of the data structure,
 * not a matter of diligence in the views.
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

    studentsOf(subject.academyId).forEach((student, index) => {
      row[student.id] = prefilled?.[index] ?? null
    })

    book[subject.id] = row
  }

  return book
}
