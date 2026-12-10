import { describe, expect, it } from 'vitest'
import { Collection } from '@/lib/collection'

interface Animal {
  id: string
  name: string
  legs: number
}

const animals = new Collection<Animal>([
  { id: 'a', name: 'Zebra', legs: 4 },
  { id: 'b', name: 'Ant', legs: 6 },
  { id: 'c', name: 'Human', legs: 2 },
])

describe('Collection', () => {
  it('finds by ID', () => {
    expect(animals.byId('b')?.name).toBe('Ant')
    expect(animals.byId('missing')).toBeUndefined()
  })

  it('throws on require with an unknown ID', () => {
    expect(() => animals.require('missing')).toThrow(/missing/)
  })

  it('stays unchanged when filtering', () => {
    const few = animals.filter((animal) => animal.legs <= 4)

    expect(few.size).toBe(2)
    // The original collection must not have changed.
    expect(animals.size).toBe(3)
  })

  it('sorts strings alphabetically', () => {
    expect(animals.sortBy((animal) => animal.name).map((animal) => animal.name)).toEqual([
      'Ant',
      'Human',
      'Zebra',
    ])
  })

  it('sorts numbers numerically', () => {
    expect(animals.sortBy((animal) => animal.legs).map((animal) => animal.legs)).toEqual([2, 4, 6])
  })

  it('is iterable', () => {
    expect([...animals]).toHaveLength(3)
  })
})
