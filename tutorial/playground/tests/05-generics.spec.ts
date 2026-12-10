import { describe, expect, it } from 'vitest'
import { first, groupBy, onlyFields, Registry } from '@target/05-generics'

interface Subject {
  id: string
  name: string
  semester: number
}

const subjects: Subject[] = [
  { id: 'f01', name: 'Mathematics I', semester: 1 },
  { id: 'f03', name: 'Databases', semester: 2 },
  { id: 'f04', name: 'Operating Systems', semester: 2 },
]

describe('05 — Generics', () => {
  it('first keeps the element type', () => {
    const value = first(['a', 'b'])

    // If the type is right, this is allowed without a cast.
    expect(value?.toUpperCase()).toBe('A')
    expect(first([])).toBeUndefined()
  })

  it('groupBy groups by key', () => {
    const bySemester = groupBy(subjects, (subject) => subject.semester)

    expect(Object.keys(bySemester)).toEqual(['1', '2'])
    expect(bySemester[2]?.map((s) => s.id)).toEqual(['f03', 'f04'])
  })

  it('onlyFields takes a subset', () => {
    expect(onlyFields(subjects[0]!, ['id', 'name'])).toEqual({ id: 'f01', name: 'Mathematics I' })
  })

  describe('Registry', () => {
    // Deliberately a function instead of a constant: as long as the constructor
    // still contains `throw new Error('TODO')`, every test should fail on its
    // own. With `const registry = new Registry(...)` here, collecting the tests
    // would already blow up and you would see a single, meaningless error.
    const fresh = () => new Registry(subjects)

    it('knows its size', () => {
      expect(fresh().size).toBe(3)
    })

    it('looks up by ID', () => {
      expect(fresh().get('f03')?.name).toBe('Databases')
      expect(fresh().get('missing')).toBeUndefined()
    })

    it('require throws for an unknown ID', () => {
      expect(() => fresh().require('missing')).toThrow(/missing/)
    })

    it('filter leaves the original alone', () => {
      const registry = fresh()
      const second = registry.filter((subject) => subject.semester === 2)

      expect(second.size).toBe(2)
      expect(registry.size).toBe(3)
    })

    it('hands out all entries', () => {
      expect(fresh().all()).toHaveLength(3)
    })
  })
})
