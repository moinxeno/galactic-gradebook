# Chapter 12 — Everything survives a reload

> **Time:** about 1–1.5 h
> **Concepts:** [Composables](../concepts/09-composables.md)

## Where you stand

You can record and save grades. As soon as you reload the page, however, everything is gone: you are
signed out, and the grades are back to the sample data.

## What's new

You write a *composable*, a reusable function that bundles reactive logic, called
`useLocalStorage<T>`. It keeps a value in the browser's storage, and this **one** function serves both
stores.

```mermaid
flowchart TD
  Auth["stores/auth.ts<br/>currentUserId"] --> LS["+ composables/useLocalStorage.ts"]
  Grades["stores/grades.ts<br/>book + mergeWithSeed"] --> LS
  LS --> Storage[("window.localStorage")]
  classDef new stroke-width:3px
  class LS new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 12` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 12 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Start with the signature.** The type parameter `T` makes the composable work with any kind of
   value, and the type of the result follows from the fallback value that you pass in:

   **★ `src/composables/useLocalStorage.ts`** — new file
   <!-- from: tutorial/steps/12-localstorage-composable/src/composables/useLocalStorage.ts -->
   ```ts
   export function useLocalStorage<T>(
     key: string,
     fallback: T,
     parse: (raw: unknown, fallback: T) => T = (raw) => raw as T,
   ): Ref<T> { … }
   ```

   In use, it looks like this:

   <!-- example -->
   ```ts
   const id   = useLocalStorage<string | null>('gradebook.session', null)  // Ref<string | null>
   const book = useLocalStorage('gradebook.grades', createGradeBook())      // Ref<GradeBook>
   ```

2. **Read inside a `try`/`catch`.** This is not optional. If the stored text was only half written, or
   someone edited it by hand, `JSON.parse` throws an error, which would stop the app before it even
   started. In that case the composable should behave as if nothing usable had been stored.

3. **Write with a `watch` that uses `deep: true`.** Without `deep`, the watcher would only notice when
   the whole grade book is replaced, not when a single grade inside it changes. Writing needs a `catch`
   as well, because storage can be unavailable or full. Saving is a convenience here, so a failure to save should never stop the app.

   Put together, the file `src/composables/useLocalStorage.ts` looks like this:

   **★ `src/composables/useLocalStorage.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/composables/useLocalStorage.ts -->
   ```ts
   import { ref, watch, type Ref } from 'vue'

   /**
    * A `ref` that mirrors itself into localStorage.
    *
    * The type parameter `<T>` makes the composable universal: the return type
    * follows from whatever you pass in as the fallback.
    *
    *   const token = useLocalStorage<string | null>('session', null)  // Ref<string | null>
    *   const book  = useLocalStorage('grades', createGradeBook())     // Ref<GradeBook>
    *
    * `parse` is optional and checks stored data or merges it with new fields -
    * localStorage is persistent, but your data model changes over time.
    */
   export function useLocalStorage<T>(
     key: string,
     fallback: T,
     parse: (raw: unknown, fallback: T) => T = (raw) => raw as T,
   ): Ref<T> {
     const initial = readFromStorage(key)
     const state = ref(initial === undefined ? fallback : parse(initial, fallback)) as Ref<T>

     // `deep: true`, because with nested objects (the grade book) only a swap of
     // the whole reference would be reported otherwise, not a change to a single
     // entry.
     watch(
       state,
       (value) => {
         try {
           window.localStorage.setItem(key, JSON.stringify(value))
         } catch {
           // Private mode or a full quota: persistence is a convenience here,
           // not a requirement - the app keeps running without it.
         }
       },
       { deep: true },
     )

     return state
   }

   /**
    * `undefined` means "nothing usable stored".
    * The try/catch is not optional: a half-written or hand-edited entry makes
    * `JSON.parse` throw and would otherwise take down the app on startup.
    */
   function readFromStorage(key: string): unknown {
     try {
       const raw = window.localStorage.getItem(key)
       return raw === null ? undefined : JSON.parse(raw)
     } catch {
       return undefined
     }
   }
   ```

4. **Use it in the `auth` store.** `currentUserId` becomes a `useLocalStorage` value. Notice that we
   still store **only the ID**, and `currentUser` is still derived from it. Otherwise outdated data about a person could remain in storage. In `src/stores/auth.ts`:

   **✎ `src/stores/auth.ts`** — changed
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/auth.ts -->
   ```ts
   import { computed, ref } from 'vue'
   import { defineStore } from 'pinia'
   import { users } from '@/data/seed'
   import { toUsername } from '@/lib/strings'
   import { useLocalStorage } from '@/composables/useLocalStorage'
   import type { User } from '@/types/domain'

   const SESSION_KEY = 'gradebook.session'
   ```

   **✎ `src/stores/auth.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/auth.ts -->
   ```ts
   const SESSION_KEY = 'gradebook.session'

   /**
    * Setup store: the function is shaped like a `<script setup>`.
    * `ref` -> state, `computed` -> getters, plain functions -> actions.
    * Whatever you return at the end is visible from outside.
    *
    * CAUTION - this is NOT real authentication. Username and password are both
    * the last name, and the check runs in the browser. A learning exercise; real
    * sign-in happens server-side against hashed passwords.
    */
   export const useAuthStore = defineStore('auth', () => {
     /** Only the ID gets persisted, not the whole user object. */
     const currentUserId = useLocalStorage<string | null>(SESSION_KEY, null)
   ```

   **Try it:** sign in, then reload the page. This time you stay signed in, unlike in
   [chapter 07](07-login-mock.md). Then sign out and look at the key `gradebook.session` in the browser
   DevTools (*Application*, *Local Storage*).

5. **Now the `parse` parameter earns its place.** Your data model will change over time, while
   `localStorage` keeps old versions. If you add a subject to `subjects.ts`, it is missing from data
   that was saved earlier, and without special handling the view would read `undefined` and crash.

   In `src/stores/grades.ts`, the grade book now comes from the composable. First the imports at the top, then the beginning of the store:

   **✎ `src/stores/grades.ts`** — changed
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
   import { computed } from 'vue'
   import { defineStore } from 'pinia'
   import { createGradeBook, students, subjects } from '@/data/seed'
   import { isGrade } from '@/lib/grades'
   import { useLocalStorage } from '@/composables/useLocalStorage'
   import type { Grade, GradeBook, StudentId, SubjectId } from '@/types/domain'

   const GRADES_KEY = 'gradebook.grades'
   ```

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
   const GRADES_KEY = 'gradebook.grades'

   /**
    * The grade book as shared state: list and form read from the same place,
    * so a save in the form shows up in the list without any syncing by hand.
    */
   export const useGradesStore = defineStore('grades', () => {
     /**
      * The grade book, mirrored into localStorage. The third parameter merges
      * stored data with the current seed: add a subject later and it's missing
      * from old stored states - without the merge `book.value['f07']` would be
      * `undefined` and the view would run into an error.
      */
     const book = useLocalStorage<GradeBook>(GRADES_KEY, createGradeBook(), mergeWithSeed)
   ```

   The function `mergeWithSeed` lets the sample data provide the **structure** and the stored data
   provide the **values**, and it only accepts values that pass `isGrade`. One detail is easy to get
   wrong: "the key is missing" and "the value is `null`" mean different things. A missing key means
   that the person is new, so the value from the sample data is used. A stored `null` means that someone
   deliberately cleared the grade, so it must stay `null`. Write `mergeWithSeed` below the store, at the end of the file:

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
       saveSubject,
       resetAll,
     }
   })

   /**
    * Merges stored data with the current seed.
    * The seed provides the structure (which subjects, which students), the
    * stored state provides the values - and only if they are valid.
    */
   function mergeWithSeed(raw: unknown, fallback: GradeBook): GradeBook {
     if (typeof raw !== 'object' || raw === null) return fallback

     const stored = raw as Record<string, unknown>
     const merged: GradeBook = {}

     for (const [subjectId, seedRow] of Object.entries(fallback)) {
       const storedRow = stored[subjectId]
       if (typeof storedRow !== 'object' || storedRow === null) {
         merged[subjectId] = { ...seedRow }
         continue
       }

       const row: Record<StudentId, Grade | null> = {}
       for (const studentId of Object.keys(seedRow)) {
         // "Key missing" and "value is null" are two different things: a missing
         // key means the person is new -> seed value. A stored null means the
         // grade was cleared on purpose -> null stays null.
         if (!Object.hasOwn(storedRow, studentId)) {
           row[studentId] = seedRow[studentId] ?? null
           continue
         }
         const value = (storedRow as Record<string, unknown>)[studentId]
         row[studentId] = isGrade(value) ? value : null
       }
       merged[subjectId] = row
     }

     return merged
   }
   ```

6. **Offer a way to reset.** Add `resetAll()` to the store (it assigns
   `book.value = createGradeBook()`) and a modest link on the sign-in screen that asks for confirmation
   with `window.confirm`. Without it, you could never return to a clean starting state while you are developing:

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
         row[student.id] = isGrade(value) ? value : null
       }

       book.value = { ...book.value, [subjectId]: row }
     }

     /** Back to the shipped state. */
     function resetAll(): void {
       book.value = createGradeBook()
     }
   ```

   Add `resetAll` to the `return` of the store:

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/12-localstorage-composable/src/stores/grades.ts -->
   ```ts
     return {
       book,
       gradedCountBySubject,
       gradesForSubject,
       gradeMapForSubject,
       gradeOf,
       saveSubject,
       resetAll,
     }
   ```

   Then change `src/views/LoginView.vue`:

   **✎ `src/views/LoginView.vue`** — changed
   <!-- from: tutorial/steps/12-localstorage-composable/src/views/LoginView.vue -->
   ```vue
   <script setup lang="ts">
   import { ref } from 'vue'
   import { useRoute, useRouter } from 'vue-router'
   import { storeToRefs } from 'pinia'
   import { accessEntries } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { homeRouteFor } from '@/router'

   const auth = useAuthStore()
   const gradesStore = useGradesStore()
   …
     password.value = login
     auth.clearError()
     accountsOpen.value = false
   }

   function resetData() {
     const confirmed = window.confirm(
       'All recorded assessments will be restored to their shipped state. Continue?',
     )
     if (confirmed) gradesStore.resetAll()
   }
   </script>
   …
                 {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
               </span>
               <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
             </button>
           </li>
         </ul>
       </div>

       <p class="mt-6 text-center text-xs text-slate-500">
         All assessments live in this browser only.
         <button type="button" class="underline hover:text-slate-800" @click="resetData">
           Reset demo data
         </button>
       </p>
     </div>
   ```

7. **Look at the stored data.** In the browser DevTools, open *Application*, then *Local Storage*, then
   `localhost:5173`. You will find two keys, `gradebook.session` and `gradebook.grades`. Change a value
   by hand into something broken, for example `{"f01": 42}`, reload the page and watch `mergeWithSeed`
   repair it.

### Polish

There is only one small addition. The reset link sits below the card in
`text-center text-xs text-slate-500`, and the button inside it uses
`underline hover:text-slate-800`. Actions that destroy data but are rarely needed belong in the small
print, not next to *Sign in*.

## What's still simplified

Saving works well enough for this project. These limits remain.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| The `localStorage` key is a plain string in the module. | One constant per store is enough. | — |
| A session never expires. | This is a learning project without a backend. | — |
| With two open tabs, whichever writes last wins. | Reacting to `storage` events would be an exercise of its own. | — |
| The merge logic only knows the grade book. | There is nothing else to migrate. | — |

## Review

Before you continue, check that your app behaves as follows.

- [ ] After signing in and reloading, you are still signed in and on the same page.
- [ ] Saved grades are still there after a reload.
- [ ] In the DevTools, *Application* and then *Local Storage* shows two entries.
- [ ] If you break a stored value by hand (for example `{{{`) and reload, the app still starts.
- [ ] If you add a subject to `subjects.ts` and reload, it appears without grades, and everything else
      is unchanged.
- [ ] If you set a grade to `9` by hand and reload, it becomes `null`, and nothing crashes.
- [ ] The reset link brings you back to the state the app was delivered with.
- [ ] Local storage holds only the user's **ID**, not their name or role.

## Commit

Your data now survives a reload, so save this state.

```bash
git add -A && git commit -m "feat: persist session and grades in localStorage"
```

## Further reading

- [Concepts: Composables](../concepts/09-composables.md) explains composables and the generic
  `useLocalStorage<T>`.
- `reference/src/composables/useLocalStorage.ts` shows the finished composable.
- `reference/src/stores/grades.ts` contains `mergeWithSeed` near the bottom.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/12-localstorage-composable/`](../../steps/12-localstorage-composable/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 12
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/12-localstorage-composable
```

**4 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue
    GradeBadge.vue
    GradeInput.vue
    StatTile.vue
  composables/
    useLocalStorage.ts ......     ★ new
    useRandomGrades.ts
  data/
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts
    strings.ts
  router/
    index.ts
  stores/
    auth.ts ................. ✎ changed
    grades.ts ............... ✎ changed
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue ........... ✎ changed
    NotFoundView.vue
  App.vue
  main.ts
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json  (generated)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details><summary><code>src/composables/useLocalStorage.ts</code> — new</summary>

```ts
import { ref, watch, type Ref } from 'vue'

/**
 * A `ref` that mirrors itself into localStorage.
 *
 * The type parameter `<T>` makes the composable universal: the return type
 * follows from whatever you pass in as the fallback.
 *
 *   const token = useLocalStorage<string | null>('session', null)  // Ref<string | null>
 *   const book  = useLocalStorage('grades', createGradeBook())     // Ref<GradeBook>
 *
 * `parse` is optional and checks stored data or merges it with new fields -
 * localStorage is persistent, but your data model changes over time.
 */
export function useLocalStorage<T>(
  key: string,
  fallback: T,
  parse: (raw: unknown, fallback: T) => T = (raw) => raw as T,
): Ref<T> {
  const initial = readFromStorage(key)
  const state = ref(initial === undefined ? fallback : parse(initial, fallback)) as Ref<T>

  // `deep: true`, because with nested objects (the grade book) only a swap of
  // the whole reference would be reported otherwise, not a change to a single
  // entry.
  watch(
    state,
    (value) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(value))
      } catch {
        // Private mode or a full quota: persistence is a convenience here,
        // not a requirement - the app keeps running without it.
      }
    },
    { deep: true },
  )

  return state
}

/**
 * `undefined` means "nothing usable stored".
 * The try/catch is not optional: a half-written or hand-edited entry makes
 * `JSON.parse` throw and would otherwise take down the app on startup.
 */
function readFromStorage(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}
```

</details>

<details open><summary><code>src/stores/auth.ts</code> — changed</summary>

```diff
 import { computed, ref } from 'vue'
 import { defineStore } from 'pinia'
 import { users } from '@/data/seed'
 import { toUsername } from '@/lib/strings'
+import { useLocalStorage } from '@/composables/useLocalStorage'
 import type { User } from '@/types/domain'
 
+const SESSION_KEY = 'gradebook.session'
+
 /**
  * Setup store: the function is shaped like a `<script setup>`.
  * `ref` -> state, `computed` -> getters, plain functions -> actions.
  * Whatever you return at the end is visible from outside.
  *
  * CAUTION - this is NOT real authentication. Username and password are both
  * the last name, and the check runs in the browser. A learning exercise; real
  * sign-in happens server-side against hashed passwords.
  */
 export const useAuthStore = defineStore('auth', () => {
-  /** Only the ID, not the whole user object. */
-  const currentUserId = ref<string | null>(null)
+  /** Only the ID gets persisted, not the whole user object. */
+  const currentUserId = useLocalStorage<string | null>(SESSION_KEY, null)
   const error = ref<string | null>(null)
 
   /**
    * The user object is read fresh from the master data on every access.
    * Storing it would create a second source of truth that goes stale after
    * the next data change.
    */
   const currentUser = computed<User | null>(() => {
     if (currentUserId.value === null) return null
     return users.find((user) => user.id === currentUserId.value) ?? null
   })
 
   const isAuthenticated = computed(() => currentUser.value !== null)
   const role = computed(() => currentUser.value?.role ?? null)
   const isLecturer = computed(() => role.value === 'lecturer')
   const isStudent = computed(() => role.value === 'student')
 
   /**
    * Sign-in. Returns `true` on success; on failure the message is in `error`.
    * Deliberately no `throw`: a wrong password is a normal outcome, not an
    * exceptional one.
    */
   function login(username: string, password: string): boolean {
     const normalized = toUsername(username)
 
     const match = users.find((user) => toUsername(user.lastName) === normalized)
 
     // The same message for an unknown user: don't reveal which part was wrong.
     // (With real sign-in that's a security principle.)
     if (match === undefined || toUsername(password) !== normalized) {
       error.value = 'Username or password is incorrect.'
       return false
     }
 
     currentUserId.value = match.id
     error.value = null
     return true
   }
 
   function logout(): void {
     currentUserId.value = null
     error.value = null
   }
 
   function clearError(): void {
     error.value = null
   }
 
   return {
     currentUserId,
     currentUser,
     error,
     isAuthenticated,
     role,
     isLecturer,
     isStudent,
     login,
     logout,
     clearError,
   }
 })
```

</details>

<details open><summary><code>src/stores/grades.ts</code> — changed</summary>

```diff
-import { computed, ref } from 'vue'
+import { computed } from 'vue'
 import { defineStore } from 'pinia'
 import { createGradeBook, students, subjects } from '@/data/seed'
 import { isGrade } from '@/lib/grades'
-import type { Grade, StudentId, SubjectId } from '@/types/domain'
+import { useLocalStorage } from '@/composables/useLocalStorage'
+import type { Grade, GradeBook, StudentId, SubjectId } from '@/types/domain'
 
+const GRADES_KEY = 'gradebook.grades'
+
 /**
  * The grade book as shared state: list and form read from the same place,
  * so a save in the form shows up in the list without any syncing by hand.
  */
 export const useGradesStore = defineStore('grades', () => {
-  const book = ref(createGradeBook())
+  /**
+   * The grade book, mirrored into localStorage. The third parameter merges
+   * stored data with the current seed: add a subject later and it's missing
+   * from old stored states - without the merge `book.value['f07']` would be
+   * `undefined` and the view would run into an error.
+   */
+  const book = useLocalStorage<GradeBook>(GRADES_KEY, createGradeBook(), mergeWithSeed)
 
   /** All grades of a subject, in roster order. */
   function gradesForSubject(subjectId: SubjectId): (Grade | null)[] {
     const row = book.value[subjectId] ?? {}
     return students.map((student) => row[student.id] ?? null)
   }
 
   /** The same data as an object - for the draft in the form. */
   function gradeMapForSubject(subjectId: SubjectId): Record<StudentId, Grade | null> {
     const row = book.value[subjectId] ?? {}
     // A shallow copy: the caller must not mutate the store by accident.
     // Without it, every keystroke in the form would land in the store
     // directly - and "discard" would be impossible.
     return Object.fromEntries(students.map((student) => [student.id, row[student.id] ?? null]))
   }
 
   function gradeOf(subjectId: SubjectId, studentId: StudentId): Grade | null {
     return book.value[subjectId]?.[studentId] ?? null
   }
 
   /**
    * Takes over a complete draft for one subject.
    *
    * Deliberately *one* call instead of many single setters: the form works on
    * a local draft and commits only on save. Exactly one write - and from
    * chapter 12 on, exactly one localStorage write.
    */
   function saveSubject(subjectId: SubjectId, draft: Record<StudentId, Grade | null>): void {
     const row: Record<StudentId, Grade | null> = {}
 
     for (const student of students) {
       const value = draft[student.id]
       // Whatever the form put in there: only a valid grade gets in.
       row[student.id] = isGrade(value) ? value : null
     }
 
     book.value = { ...book.value, [subjectId]: row }
   }
 
+  /** Back to the shipped state. */
+  function resetAll(): void {
+    book.value = createGradeBook()
+  }
+
   /** Subject ID -> number of grades already assigned. For the progress column. */
   const gradedCountBySubject = computed<Record<SubjectId, number>>(() =>
     Object.fromEntries(
       subjects.map((subject) => [
         subject.id,
         gradesForSubject(subject.id).filter((grade) => grade !== null).length,
       ]),
     ),
   )
 
   return {
     book,
     gradedCountBySubject,
     gradesForSubject,
     gradeMapForSubject,
     gradeOf,
     saveSubject,
+    resetAll,
   }
 })
+
+/**
+ * Merges stored data with the current seed.
+ * The seed provides the structure (which subjects, which students), the
+ * stored state provides the values - and only if they are valid.
+ */
+function mergeWithSeed(raw: unknown, fallback: GradeBook): GradeBook {
+  if (typeof raw !== 'object' || raw === null) return fallback
+
+  const stored = raw as Record<string, unknown>
+  const merged: GradeBook = {}
+
+  for (const [subjectId, seedRow] of Object.entries(fallback)) {
+    const storedRow = stored[subjectId]
+    if (typeof storedRow !== 'object' || storedRow === null) {
+      merged[subjectId] = { ...seedRow }
+      continue
+    }
+
+    const row: Record<StudentId, Grade | null> = {}
+    for (const studentId of Object.keys(seedRow)) {
+      // "Key missing" and "value is null" are two different things: a missing
+      // key means the person is new -> seed value. A stored null means the
+      // grade was cleared on purpose -> null stays null.
+      if (!Object.hasOwn(storedRow, studentId)) {
+        row[studentId] = seedRow[studentId] ?? null
+        continue
+      }
+      const value = (storedRow as Record<string, unknown>)[studentId]
+      row[studentId] = isGrade(value) ? value : null
+    }
+    merged[subjectId] = row
+  }
+
+  return merged
+}
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { ref } from 'vue'
 import { useRoute, useRouter } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { accessEntries } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
+import { useGradesStore } from '@/stores/grades'
 import { homeRouteFor } from '@/router'
 
 const auth = useAuthStore()
+const gradesStore = useGradesStore()
 const router = useRouter()
 const route = useRoute()
 
 // storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
 // value once, and the connection to the store is gone.
 const { error } = storeToRefs(auth)
 
 const username = ref('')
 const password = ref('')
 const accountsOpen = ref(false)
 
 const accounts = accessEntries()
 
 function handleSubmit() {
   if (!auth.login(username.value, password.value)) {
     password.value = ''
     return
   }
 
   // `redirect` comes from the guard when someone opened a protected URL
   // directly. It's a query parameter and therefore controlled from outside, so
   // accept only a path within this app. `router.push` never leaves the site,
   // but `window.location` would - and `//example.com` also starts with "/".
   const redirect = route.query.redirect
   if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
     router.push(redirect)
     return
   }
 
   router.push(homeRouteFor(auth.role!))
 }
 
 /** Copies an account from the list into both fields. */
 function pickLogin(login: string) {
   username.value = login
   password.value = login
   auth.clearError()
   accountsOpen.value = false
 }
+
+function resetData() {
+  const confirmed = window.confirm(
+    'All recorded assessments will be restored to their shipped state. Continue?',
+  )
+  if (confirmed) gradesStore.resetAll()
+}
 </script>
 
 <template>
   <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
     <h2 class="text-xl font-semibold">Sign in</h2>
     <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>
 
     <!--
       A real <form> with @submit.prevent instead of a button with @click: only
       then does Enter in a field work, and password managers recognise it.
     -->
     <form class="mt-4 space-y-4" @submit.prevent="handleSubmit">
       <label class="block text-sm font-medium">
         Username
         <input
           v-model="username"
           autocomplete="username"
           placeholder="e.g. yoda"
           class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
           @input="auth.clearError()"
         />
       </label>
       <label class="block text-sm font-medium">
         Password
         <input
           v-model="password"
           type="password"
           autocomplete="current-password"
           class="mt-1 block w-full rounded border px-3 py-2"
           :class="error ? 'border-red-500' : 'border-slate-300'"
         />
       </label>
       <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
       <button
         type="submit"
         class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
       >
         Sign in
       </button>
     </form>
 
     <div class="mt-4 border-t border-slate-200 pt-4">
       <button
         type="button"
         class="text-sm text-sky-700 hover:underline"
         :aria-expanded="accountsOpen"
         @click="accountsOpen = !accountsOpen"
       >
         {{ accountsOpen ? 'Hide accounts' : 'Show accounts' }}
       </button>
 
       <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
         <li v-for="entry in accounts" :key="entry.id">
           <button
             type="button"
             class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
             @click="pickLogin(entry.login)"
           >
             <span :class="entry.isLecturer && 'font-medium'">
               {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
             </span>
             <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
           </button>
         </li>
       </ul>
     </div>
+
+    <p class="mt-6 text-center text-xs text-slate-500">
+      All assessments live in this browser only.
+      <button type="button" class="underline hover:text-slate-800" @click="resetData">
+        Reset demo data
+      </button>
+    </p>
   </div>
 </template>
```

</details>

<!-- listing:end -->
