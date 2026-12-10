import { describe, expect, it } from 'vitest'
import {
  ectsPerLecturer,
  indexById,
  lecturerEmail,
  lecturerName,
  sameContent,
  summary,
  withEcts,
  type Subject,
} from '@target/02-objects'

const maths: Subject = {
  id: 'f01',
  name: 'Mathematics I',
  ects: 6,
  lecturer: { name: 'Weber', email: 'weber@example.org' },
}
const os: Subject = { id: 'f04', name: 'Operating Systems', ects: 5 }

describe('02 — Objects', () => {
  it('withEcts returns a copy', () => {
    const changed = withEcts(maths, 9)

    expect(changed.ects).toBe(9)
    expect(maths.ects).toBe(6)
    // It really has to be a different object, not the same one.
    expect(changed).not.toBe(maths)
  })

  it('lecturerName falls back to "unassigned"', () => {
    expect(lecturerName(maths)).toBe('Weber')
    expect(lecturerName(os)).toBe('unassigned')
  })

  it('lecturerEmail copes with two levels of missing data', () => {
    expect(lecturerEmail(maths)).toBe('weber@example.org')
    expect(lecturerEmail(os)).toBeNull()
    expect(lecturerEmail({ ...maths, lecturer: { name: 'X' } })).toBeNull()
  })

  it('indexById builds a lookup table', () => {
    expect(indexById([maths, os])['f04']?.name).toBe('Operating Systems')
  })

  it('ectsPerLecturer adds up', () => {
    expect(ectsPerLecturer([maths, os, { ...maths, id: 'f02', ects: 4 }])).toEqual({
      Weber: 10,
      unassigned: 5,
    })
  })

  it('summary contains only two fields', () => {
    expect(summary(maths)).toEqual({ id: 'f01', name: 'Mathematics I' })
    expect(Object.keys(summary(maths))).toHaveLength(2)
  })

  it('sameContent compares values, not references', () => {
    const copy = { ...maths }

    expect(copy === maths).toBe(false)
    expect(sameContent(copy, maths)).toBe(true)
    expect(sameContent(maths, os)).toBe(false)
  })
})
