import { computed } from 'vue'
import { defineStore } from 'pinia'
import { createGradeBook, students, subjects } from '@/data/seed'
import { isGrade } from '@/lib/grades'
import { useLocalStorage } from '@/composables/useLocalStorage'
import type { Grade, GradeBook, StudentId, Subject, SubjectId } from '@/types/domain'

const GRADES_KEY = 'gradebook.grades'

/** One grade per subject - the view a trainee has of themselves. */
export interface StudentGradeRow {
  subject: Subject
  grade: Grade | null
}

/**
 * The grade book as shared state: list and form read from the same place,
 * so a save in the form shows up in the list without any syncing by hand.
 */
export const useGradesStore = defineStore('grades', () => {
  /**
   * The grade book, mirrored into localStorage. The third parameter merges
   * stored data with the current seed: add a subject later and it's missing
   * from old stored states - without the merge `book.value['f07']` would be
   * `undefined` and the view would run into an error.
   */
  const book = useLocalStorage<GradeBook>(GRADES_KEY, createGradeBook(), mergeWithSeed)

  /** All grades of a subject, in roster order. */
  function gradesForSubject(subjectId: SubjectId): (Grade | null)[] {
    const row = book.value[subjectId] ?? {}
    return students.map((student) => row[student.id] ?? null)
  }

  /** The same data as an object - for the draft in the form. */
  function gradeMapForSubject(subjectId: SubjectId): Record<StudentId, Grade | null> {
    const row = book.value[subjectId] ?? {}
    // A shallow copy: the caller must not mutate the store by accident.
    // Without it, every keystroke in the form would land in the store
    // directly - and "discard" would be impossible.
    return Object.fromEntries(students.map((student) => [student.id, row[student.id] ?? null]))
  }

  /** Every subject with this trainee's grade. */
  function gradesForStudent(studentId: StudentId): StudentGradeRow[] {
    return subjects.map((subject) => ({
      subject,
      grade: book.value[subject.id]?.[studentId] ?? null,
    }))
  }

  function gradeOf(subjectId: SubjectId, studentId: StudentId): Grade | null {
    return book.value[subjectId]?.[studentId] ?? null
  }

  /**
   * Takes over a complete draft for one subject.
   *
   * Deliberately *one* call instead of many single setters: the form works on
   * a local draft and commits only on save. Exactly one write - and from
   * chapter 12 on, exactly one localStorage write.
   */
  function saveSubject(subjectId: SubjectId, draft: Record<StudentId, Grade | null>): void {
    const row: Record<StudentId, Grade | null> = {}

    for (const student of students) {
      const value = draft[student.id]
      // Whatever the form put in there: only a valid grade gets in.
      row[student.id] = isGrade(value) ? value : null
    }

    book.value = { ...book.value, [subjectId]: row }
  }

  /** Back to the shipped state. */
  function resetAll(): void {
    book.value = createGradeBook()
  }

  /** Subject ID -> number of grades already assigned. For the progress column. */
  const gradedCountBySubject = computed<Record<SubjectId, number>>(() =>
    Object.fromEntries(
      subjects.map((subject) => [
        subject.id,
        gradesForSubject(subject.id).filter((grade) => grade !== null).length,
      ]),
    ),
  )

  return {
    book,
    gradedCountBySubject,
    gradesForSubject,
    gradeMapForSubject,
    gradesForStudent,
    gradeOf,
    saveSubject,
    resetAll,
  }
})

/**
 * Merges stored data with the current seed.
 * The seed provides the structure (which subjects, which students), the
 * stored state provides the values - and only if they are valid.
 */
function mergeWithSeed(raw: unknown, fallback: GradeBook): GradeBook {
  if (typeof raw !== 'object' || raw === null) return fallback

  const stored = raw as Record<string, unknown>
  const merged: GradeBook = {}

  for (const [subjectId, seedRow] of Object.entries(fallback)) {
    const storedRow = stored[subjectId]
    if (typeof storedRow !== 'object' || storedRow === null) {
      merged[subjectId] = { ...seedRow }
      continue
    }

    const row: Record<StudentId, Grade | null> = {}
    for (const studentId of Object.keys(seedRow)) {
      // "Key missing" and "value is null" are two different things: a missing
      // key means the person is new -> seed value. A stored null means the
      // grade was cleared on purpose -> null stays null.
      if (!Object.hasOwn(storedRow, studentId)) {
        row[studentId] = seedRow[studentId] ?? null
        continue
      }
      const value = (storedRow as Record<string, unknown>)[studentId]
      row[studentId] = isGrade(value) ? value : null
    }
    merged[subjectId] = row
  }

  return merged
}
