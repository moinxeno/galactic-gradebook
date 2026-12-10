import { describe, expect, it } from 'vitest'
import {
  average,
  distribution,
  formatAverage,
  formatGrade,
  gradedCount,
  gradeLabel,
  isGrade,
  isPassing,
  parseGrade,
  passRate,
} from '@/lib/grades'

describe('isGrade', () => {
  it('accepts exactly 1 to 5', () => {
    expect([1, 2, 3, 4, 5].every(isGrade)).toBe(true)
  })

  it('rejects everything else', () => {
    // '3' as a string is the case that comes out of forms in practice.
    for (const value of [0, 6, -1, 2.5, '3', null, undefined, NaN]) {
      expect(isGrade(value)).toBe(false)
    }
  })
})

describe('parseGrade', () => {
  it('reads digits', () => {
    expect(parseGrade('3')).toBe(3)
    expect(parseGrade(' 1 ')).toBe(1)
  })

  it('accepts a decimal comma, but no values in between', () => {
    expect(parseGrade('2,0')).toBe(2)
    expect(parseGrade('2,5')).toBeUndefined()
  })

  it('tells empty apart from invalid', () => {
    // This is the core: a cleared field is allowed, nonsense isn't.
    expect(parseGrade('')).toBeNull()
    expect(parseGrade('   ')).toBeNull()
    expect(parseGrade('9')).toBeUndefined()
    expect(parseGrade('abc')).toBeUndefined()
  })
})

describe('average', () => {
  it('averages assigned grades only', () => {
    // null must not count as 0 - otherwise the result would be 1.5.
    expect(average([1, 2, null, 3])).toBe(2)
  })

  it('returns null instead of NaN when nothing is assessed', () => {
    expect(average([])).toBeNull()
    expect(average([null, null])).toBeNull()
  })
})

describe('distribution', () => {
  it('counts per grade and leaves no gaps', () => {
    expect(distribution([1, 1, 3, null, 5])).toEqual({ 1: 2, 2: 0, 3: 1, 4: 0, 5: 1 })
  })
})

describe('passRate', () => {
  it('counts a 5 as failed', () => {
    expect(isPassing(4)).toBe(true)
    expect(isPassing(5)).toBe(false)
    expect(passRate([1, 2, 5, 5])).toBe(50)
  })

  it('ignores places that are not assessed', () => {
    expect(passRate([1, null, null])).toBe(100)
    expect(passRate([null])).toBeNull()
  })
})

describe('gradeLabel', () => {
  it('uses the neutral labels by default', () => {
    expect(gradeLabel(1)).toBe('very good')
  })

  it('takes a table of its own', () => {
    const labels = { 1: 'a', 2: 'b', 3: 'c', 4: 'd', 5: 'e' } as const
    expect(gradeLabel(5, labels)).toBe('e')
  })
})

describe('formatting', () => {
  it('shows missing values as a dash', () => {
    expect(formatGrade(null)).toBe('–')
    expect(formatAverage(null)).toBe('–')
  })

  it('uses the German decimal comma', () => {
    expect(formatAverage(2.3456)).toBe('2,3')
  })

  it('counts assigned grades', () => {
    expect(gradedCount([1, null, 3])).toBe(2)
  })
})
