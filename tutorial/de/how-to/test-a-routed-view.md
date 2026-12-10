# Eine geroutete View testen

**Ziel:** Verhalten testen, das nur beim Navigieren existiert, etwa einen Leave-Guard.

## Bevor du anfängst

Vitest ist eingerichtet (Kapitel 19), und die View ist über deinen Router erreichbar. Das Beispiel
ist der Test der Referenz für ungespeicherte Noten.

## Schritte

1. `src/views/__tests__/<View>.spec.ts` anlegen.
2. Den **echten** Router verwenden und rendern, was er in `<RouterView>` setzt. Eine einzeln
   gemountete Komponente bekommt ihre Route-Guards nie aufgerufen.

   <!-- from: reference/src/views/__tests__/GradeEntryView.spec.ts -->
   ```ts
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
   import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
   import { createPinia, setActivePinia } from 'pinia'
   import { RouterView } from 'vue-router'
   import router, { signOut } from '@/router'
   import { useAuthStore } from '@/stores/auth'
   ```

3. Eine Hilfsfunktion schreiben, die die App in den Zustand bringt, den du testest: anmelden,
   navigieren, mounten, warten.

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

4. Zwischen den Tests zurücksetzen. Das Unmounten entfernt auch die Guards der View.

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

5. Dialoge mit einem Spy beantworten, dann navigieren und Route und Zustand prüfen:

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

## Prüfen

```bash
npm run test:unit
```

Dann das Verhalten absichtlich kaputt machen, zum Beispiel `onBeforeRouteUpdate` entfernen, und
zusehen, wie der Test rot wird. Ein Guard-Test, der nicht scheitern kann, beweist nichts.

## Siehe auch

- [Tests mit Vitest](../concepts/13-tests-vitest.md): was zu testen sich lohnt
- [Vue Router](../concepts/07-router.md): welcher Guard wann läuft
