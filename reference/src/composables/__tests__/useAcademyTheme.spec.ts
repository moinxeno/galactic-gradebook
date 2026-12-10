import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope, nextTick } from 'vue'
import { useAcademyPreview, useAcademyTheme } from '@/composables/useAcademyTheme'
import { useAuthStore } from '@/stores/auth'

/**
 * `useAcademyTheme` registers watchers. Outside a component they need a scope,
 * otherwise Vue warns and the watchers are never cleaned up.
 */
function runTheme() {
  const scope = effectScope()
  scope.run(() => useAcademyTheme())
  return scope
}

describe('useAcademyTheme', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setActivePinia(createPinia())
    delete document.documentElement.dataset.academy
    useAcademyPreview().previewAcademyId.value = 'jedi'
  })

  it('starts signed out with the preview', async () => {
    runTheme()
    await nextTick()

    expect(document.documentElement.dataset.academy).toBe('jedi')
  })

  it('follows the choice on the sign-in screen', async () => {
    runTheme()
    const { previewAcademyId } = useAcademyPreview()

    previewAcademyId.value = 'empire'
    await nextTick()

    expect(document.documentElement.dataset.academy).toBe('empire')
  })

  it('lets the real academy beat the preview', async () => {
    runTheme()
    const auth = useAuthStore()

    // Jedi previewed, but signed in as a Sith acolyte.
    auth.login('maul', 'maul')
    await nextTick()

    expect(document.documentElement.dataset.academy).toBe('sith')
  })

  it('stays with the last real academy after signing out', async () => {
    runTheme()
    const auth = useAuthStore()
    auth.login('thrawn', 'thrawn')
    await nextTick()

    auth.logout()
    await nextTick()

    // Without remembering it, signing out would jump back to Jedi visually.
    expect(document.documentElement.dataset.academy).toBe('empire')
    expect(useAcademyPreview().previewAcademyId.value).toBe('empire')
  })

  it('keeps the academy of a restored session after signing out', async () => {
    // After a reload the user is signed in BEFORE the theme starts watching.
    const auth = useAuthStore()
    auth.login('bane', 'bane')
    runTheme()

    auth.logout()
    await nextTick()

    expect(document.documentElement.dataset.academy).toBe('sith')
  })

  it('shares the preview state between all callers', () => {
    // The ref sits outside the function - that's why it's the same one.
    const a = useAcademyPreview()
    const b = useAcademyPreview()

    a.previewAcademyId.value = 'rebels'

    expect(b.previewAcademyId.value).toBe('rebels')
  })
})
