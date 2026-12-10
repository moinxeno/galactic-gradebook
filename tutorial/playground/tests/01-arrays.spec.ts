import { describe, expect, it } from 'vitest'
import {
  allGrades,
  asText,
  average,
  distribution,
  findStudent,
  goodGrades,
  hasFailures,
  sortByAverage,
  sum,
  type Grade,
  type Student,
} from '@target/01-arrays'

const all: Student[] = [
  { name: 'Berger', grades: [3, 4] },
  { name: 'Ackermann', grades: [1, 2] },
  { name: 'Conrad', grades: [5, 5] },
]

describe('01 — Arrays', () => {
  it('goodGrades keeps 3 and better', () => {
    expect(goodGrades([1, 3, 4, 5, 2])).toEqual([1, 3, 2])
  })

  it('asText translates every grade', () => {
    expect(asText([1, 5])).toEqual(['very good', 'insufficient'])
  })

  it('sum adds up and copes with an empty list', () => {
    expect(sum([1, 2, 3])).toBe(6)
    expect(sum([])).toBe(0)
  })

  it('average returns null instead of NaN', () => {
    expect(average([2, 4])).toBe(3)
    expect(average([])).toBeNull()
  })

  it('findStudent finds or returns undefined', () => {
    expect(findStudent(all, 'Conrad')?.grades).toEqual([5, 5])
    expect(findStudent(all, 'Nobody')).toBeUndefined()
  })

  it('hasFailures spots a 5', () => {
    expect(hasFailures(all)).toBe(true)
    expect(hasFailures([{ name: 'X', grades: [1] }])).toBe(false)
  })

  it('sortByAverage puts the best first', () => {
    expect(sortByAverage(all).map((s) => s.name)).toEqual(['Ackermann', 'Berger', 'Conrad'])
  })

  it('sortByAverage leaves the input alone', () => {
    const input: Student[] = [
      { name: 'B', grades: [4] },
      { name: 'A', grades: [1] },
    ]
    sortByAverage(input)

    // sort() sorts in place - without a copy, A would be in front here.
    expect(input.map((s) => s.name)).toEqual(['B', 'A'])
  })

  it('distribution counts and leaves no gaps', () => {
    expect(distribution([1, 1, 4])).toEqual({ 1: 2, 2: 0, 3: 0, 4: 1, 5: 0 })
  })

  it('allGrades flattens', () => {
    expect(allGrades(all)).toEqual<Grade[]>([3, 4, 1, 2, 5, 5])
  })
})
