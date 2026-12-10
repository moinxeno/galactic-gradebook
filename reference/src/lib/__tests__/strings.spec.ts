import { describe, expect, it } from 'vitest'
import { fullName, toUsername } from '@/lib/strings'

describe('toUsername', () => {
  it('lowercases', () => {
    expect(toUsername('Tano')).toBe('tano')
  })

  it('spells out German umlauts', () => {
    // The most common mistake would be 'muller' - ue, not u.
    expect(toUsername('Müller')).toBe('mueller')
    expect(toUsername('Dörner')).toBe('doerner')
    expect(toUsername('Groß')).toBe('gross')
  })

  it('strips accents and special characters', () => {
    expect(toUsername('Sabé')).toBe('sabe')
    expect(toUsername('Ferreira-Gómez')).toBe('ferreiragomez')
    expect(toUsername("O'Brien")).toBe('obrien')
  })
})

describe('fullName', () => {
  it('joins first and last name', () => {
    expect(fullName({ firstName: 'Ahsoka', lastName: 'Tano' })).toBe('Ahsoka Tano')
  })

  it('does not double mononyms', () => {
    // Yoda and Maul carry the same first and last name in the master data,
    // because the model demands both. "Yoda Yoda" must still never appear.
    expect(fullName({ firstName: 'Yoda', lastName: 'Yoda' })).toBe('Yoda')
    expect(fullName({ firstName: 'Maul', lastName: 'Maul' })).toBe('Maul')
  })
})
