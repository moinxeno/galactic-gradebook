import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { RouterView } from 'vue-router'
import router, { signOut } from '@/router'
import { useAuthStore } from '@/stores/auth'

/**
 * Navigation guards only run together with a router, so these tests use the
 * real one and render whatever it puts into <RouterView>.
 */
async function openSubjectWithUnsavedChanges() {
  const auth = useAuthStore()
  auth.login('yoda', 'yoda')

  // f03 has no grades yet, so any entry is an unsaved change.
  await router.push('/lecturer/subjects/f03')
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  await flushPromises()
  await wrapper.get('input').setValue('2')

  return { auth, wrapper }
}

// Unmounting also removes the view's guards before the next test.
enableAutoUnmount(afterEach)

describe('GradeEntryView: unsaved changes', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks before signing out, and "no" keeps you signed in', async () => {
    const { auth, wrapper } = await openSubjectWithUnsavedChanges()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

    await signOut()

    expect(confirm).toHaveBeenCalledOnce()
    expect(auth.isAuthenticated).toBe(true)
    expect(router.currentRoute.value.name).toBe('lecturer-grade-entry')
    expect(wrapper.get('input').element.value).toBe('2')
  })

  it('signs out after "yes", asking only once', async () => {
    const { auth } = await openSubjectWithUnsavedChanges()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

    await signOut()

    expect(confirm).toHaveBeenCalledOnce()
    expect(auth.isAuthenticated).toBe(false)
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('asks before switching to another subject', async () => {
    await openSubjectWithUnsavedChanges()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

    // Same view, other subject: this is not "leaving" the component.
    await router.push('/lecturer/subjects/f01')

    expect(confirm).toHaveBeenCalledOnce()
    expect(router.currentRoute.value.params.subjectId).toBe('f03')
  })
})
