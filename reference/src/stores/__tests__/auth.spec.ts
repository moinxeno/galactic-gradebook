import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'

describe('useAuthStore', () => {
  beforeEach(() => {
    // Without this, every test shares the same store and the same
    // localStorage - and the second test would depend on the first one's state.
    window.localStorage.clear()
    setActivePinia(createPinia())
  })

  it('starts signed out', () => {
    const auth = useAuthStore()

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.currentUser).toBeNull()
    expect(auth.role).toBeNull()
    expect(auth.academy).toBeNull()
  })

  it('signs in an instructor', () => {
    const auth = useAuthStore()

    expect(auth.login('yoda', 'yoda')).toBe(true)
    expect(auth.isLecturer).toBe(true)
    expect(auth.academy?.id).toBe('jedi')
  })

  it('signs in a trainee and brings the academy along', () => {
    const auth = useAuthStore()

    expect(auth.login('maul', 'maul')).toBe(true)
    expect(auth.isStudent).toBe(true)
    expect(auth.academy?.id).toBe('sith')
  })

  it.each([
    ['yoda', 'jedi'],
    ['bane', 'sith'],
    ['thrawn', 'empire'],
    ['organa', 'rebels'],
  ])('assigns %s to the academy %s', (login, academyId) => {
    const auth = useAuthStore()

    expect(auth.login(login, login)).toBe(true)
    expect(auth.academy?.id).toBe(academyId)
  })

  it('normalises accents in the last name', () => {
    const auth = useAuthStore()

    // Elana Sabé -> sabe. Case and accent don't matter.
    expect(auth.login('Sabé', 'sabe')).toBe(true)
    expect(auth.currentUser?.id).toBe('s40')
    expect(auth.academy?.id).toBe('rebels')
  })

  it('rejects a wrong password', () => {
    const auth = useAuthStore()

    expect(auth.login('yoda', 'secret')).toBe(false)
    expect(auth.isAuthenticated).toBe(false)
    // A key, not a sentence: the store doesn't know the language.
    expect(auth.error).toBe('login.failed')
  })

  it('does not reveal whether the user exists', () => {
    const auth = useAuthStore()

    auth.login('yoda', 'wrong')
    const knownUserError = auth.error
    auth.login('nobody', 'nobody')

    expect(auth.error).toBe(knownUserError)
  })

  it('signs out', () => {
    const auth = useAuthStore()
    auth.login('yoda', 'yoda')

    auth.logout()

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.currentUser).toBeNull()
    expect(auth.academy).toBeNull()
  })

  it('persists only the ID', async () => {
    const auth = useAuthStore()
    auth.login('yoda', 'yoda')

    // `watch` doesn't fire right away, but batched in the next tick. Without
    // this await localStorage would still return null - a trap that turns up
    // in tests all the time but never shows in the browser.
    await nextTick()

    expect(window.localStorage.getItem('gradebook.session')).toBe('"d01"')
    // Neither name nor academy end up in storage - both are derived.
    expect(window.localStorage.getItem('gradebook.session')).not.toContain('jedi')
  })
})
