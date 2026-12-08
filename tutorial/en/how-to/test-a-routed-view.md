# Test a routed view

**Goal:** test behaviour that only exists while navigating, such as a leave guard.

## Before you start

Vitest is set up (chapter 19), and the view is reachable through your router. The example is the
reference's test for unsaved grades.

## Steps

1. Create `src/views/__tests__/<View>.spec.ts`.
2. Use the **real** router and render what it puts into `<RouterView>`. A component mounted on its
   own never has its route guards called.

   <!-- from: reference/src/views/__tests__/GradeEntryView.spec.ts -->
   ```ts
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
   import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
   import { createPinia, setActivePinia } from 'pinia'
   import { RouterView } from 'vue-router'
   import router, { signOut } from '@/router'
   import { useAuthStore } from '@/stores/auth'
   ```

3. Write one helper that brings the app into the state you test: sign in, navigate, mount, wait.

   <!-- from: reference/src/views/__tests__/GradeEntryView.spec.ts -->
   ```ts
   async function openSubjectWithUnsavedChanges() {
     const auth = useAuthStore()
     auth.login('yoda', 'yoda')

     await router.push('/lecturer/subjects/f03')
     const wrapper = mount(RouterView, { global: { plugins: [router] } })
     await flushPromises()
     await wrapper.get('input').setValue('2')

     return { auth, wrapper }
   }
   ```

4. Reset between tests. Unmounting also removes the view's guards.

   <!-- from: reference/src/views/__tests__/GradeEntryView.spec.ts -->
   ```ts
   enableAutoUnmount(afterEach)

   describe('GradeEntryView: unsaved changes', () => {
     beforeEach(() => {
       window.localStorage.clear()
       setActivePinia(createPinia())
     })

     afterEach(() => {
       vi.restoreAllMocks()
     })
   ```

5. Answer dialogs with a spy, then navigate and assert on the route and the state:

   <!-- from: reference/src/views/__tests__/GradeEntryView.spec.ts -->
   ```ts
   it('asks before switching to another subject', async () => {
     await openSubjectWithUnsavedChanges()
     const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

     await router.push('/lecturer/subjects/f01')

     expect(confirm).toHaveBeenCalledOnce()
     expect(router.currentRoute.value.params.subjectId).toBe('f03')
   })
   ```

## Check

```bash
npm run test:unit
```

Then break the behaviour on purpose, for example remove `onBeforeRouteUpdate`, and see the test
fail. A guard test that can't fail proves nothing.

## See also

- [Tests](../concepts/13-tests-vitest.md): what is worth testing
- [Router](../concepts/07-router.md): which guard runs when
