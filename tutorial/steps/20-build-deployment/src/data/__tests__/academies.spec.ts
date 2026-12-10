import { describe, expect, it } from 'vitest'
import {
  academies,
  accessEntriesFor,
  createGradeBook,
  lecturers,
  students,
  studentsOf,
  subjects,
  subjectsOf,
  users,
} from '@/data/seed'
import { toUsername } from '@/lib/strings'
import { GRADES, type AcademyId } from '@/types/domain'

const ACADEMY_IDS: AcademyId[] = ['jedi', 'sith', 'empire', 'rebels']

describe('master data', () => {
  it('has four academies with one instructor each', () => {
    expect(academies.size).toBe(4)

    for (const id of ACADEMY_IDS) {
      expect(lecturers.filter((person) => person.academyId === id).size).toBe(1)
    }
  })

  it('spreads trainees and subjects evenly', () => {
    expect(students.size).toBe(40)
    expect(subjects.size).toBe(24)

    for (const id of ACADEMY_IDS) {
      expect(studentsOf(id)).toHaveLength(10)
      expect(subjectsOf(id)).toHaveLength(6)
    }
  })

  it('hands out login names that are unique across academies', () => {
    // Sign-in searches ONE collection - two identical last names couldn't be
    // told apart. This test fails the moment someone adds a person with a
    // last name that already exists.
    const logins = users.map((user) => toUsername(user.lastName))

    expect(new Set(logins).size).toBe(logins.length)
  })

  it('gives every academy complete grade labels', () => {
    for (const academy of academies) {
      for (const grade of GRADES) {
        expect(academy.gradeLabels[grade]).toBeTruthy()
      }
    }
  })
})

describe('studentsOf', () => {
  it('contains nobody from another academy', () => {
    // The domain promise: the separation between academies. The rule most
    // likely to break by accident during a refactor.
    for (const id of ACADEMY_IDS) {
      expect(studentsOf(id).every((student) => student.academyId === id)).toBe(true)
    }
  })
})

describe('createGradeBook', () => {
  it('enters only the own academy per subject', () => {
    const book = createGradeBook()

    for (const subject of subjects) {
      const ownIds = studentsOf(subject.academyId).map((student) => student.id)
      const rowIds = Object.keys(book[subject.id] ?? {})

      // Exactly the own ones - none from outside, none missing.
      expect(rowIds.sort()).toEqual([...ownIds].sort())
    }
  })

  it('has two pre-assessed subjects per academy', () => {
    const book = createGradeBook()

    for (const id of ACADEMY_IDS) {
      const graded = subjectsOf(id).filter((subject) =>
        Object.values(book[subject.id] ?? {}).some((grade) => grade !== null),
      )
      expect(graded).toHaveLength(2)
    }
  })

  it('returns a fresh object every time', () => {
    // Were it a constant, one test would influence the next.
    const first = createGradeBook()
    const second = createGradeBook()

    expect(first).not.toBe(second)
    expect(first).toEqual(second)
  })
})

describe('accessEntriesFor', () => {
  it('lists the instructor first, then ten trainees', () => {
    const entries = accessEntriesFor('jedi')

    expect(entries).toHaveLength(11)
    expect(entries[0]?.isLecturer).toBe(true)
    expect(entries.slice(1).every((entry) => !entry.isLecturer)).toBe(true)
  })

  it('keeps name and login apart', () => {
    const [lecturer] = accessEntriesFor('jedi')

    expect(lecturer?.name).toBe('Yoda')
    expect(lecturer?.login).toBe('yoda')
  })

  it('normalises accents in the login', () => {
    const sabe = accessEntriesFor('rebels').find((entry) => entry.name.includes('Sabé'))

    expect(sabe?.login).toBe('sabe')
  })

  it('does not mix academies', () => {
    const sithLogins = accessEntriesFor('sith').map((entry) => entry.login)

    expect(sithLogins).toContain('bane')
    expect(sithLogins).not.toContain('yoda')
  })
})
