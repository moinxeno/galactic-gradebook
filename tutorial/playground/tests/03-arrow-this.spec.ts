import { describe, expect, it } from 'vitest'
import { Course, counter, makeDoubler, mapIf } from '@target/03-arrow-this'

describe('03 — Functions and this', () => {
  it('makeDoubler returns a function', () => {
    expect(makeDoubler()(21)).toBe(42)
  })

  it('counter remembers where it is', () => {
    const next = counter(10)

    expect(next()).toBe(11)
    expect(next()).toBe(12)
  })

  it('two counters do not disturb each other', () => {
    const a = counter(0)
    const b = counter(100)
    a()

    expect(b()).toBe(101)
  })

  it('mapIf applies only where the condition holds', () => {
    expect(mapIf([1, 2, 3, 4], (n) => n % 2 === 0, (n) => n * 10)).toEqual([1, 20, 3, 40])
  })

  it('Course.labels finds its this', () => {
    expect(new Course('Databases').labels()).toEqual(['Course: Databases'])
  })
})
