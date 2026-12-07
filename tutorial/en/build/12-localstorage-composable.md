# Chapter 12 — Everything survives a reload

> **Time:** about 1–1.5 h
> **Concepts:** [Composables](../concepts/09-composables.md)

## Where you stand

Recording and saving grades works. Hitting reload wipes it all out: session gone, grades back
to the seed.

## What's new

A generic `useLocalStorage<T>` — **one** composable that serves both stores.

```mermaid
flowchart TD
  Auth["stores/auth.ts<br/>currentUserId"] --> LS["+ composables/useLocalStorage.ts"]
  Grades["stores/grades.ts<br/>book + mergeWithSeed"] --> LS
  LS --> Storage[("window.localStorage")]
  classDef new stroke-width:3px
  class LS new
```

## The path

1. **The signature first.** The type parameter makes the composable universal — the return
   type follows from the fallback:

   ```ts
   export function useLocalStorage<T>(
     key: string,
     fallback: T,
     parse: (raw: unknown, fallback: T) => T = (raw) => raw as T,
   ): Ref<T>
   ```

   ```ts
   const id   = useLocalStorage<string | null>('gradebook.session', null)  // Ref<string | null>
   const book = useLocalStorage('gradebook.grades', createGradeBook())      // Ref<GradeBook>
   ```

2. **Read with `try`/`catch`.** Not optional: a half-written or hand-edited entry makes
   `JSON.parse` throw, and that would take down the app on startup. `undefined` means "nothing
   usable stored".

3. **Write through a `watch` with `deep: true`.** Without `deep`, the nested grade book would
   only report a whole-reference swap, not the change of a single entry. Writing needs a
   `catch` too: private browsing or a full quota is no reason to halt the app — persistence
   here is a convenience, not a requirement.

4. **Wire it into the `auth` store.** `currentUserId` becomes a `useLocalStorage`. Note that
   **only the ID** is still persisted and `currentUser` stays derived — otherwise you'd have
   stale person data sitting in storage.

5. **The `parse` parameter earns its keep now.** Your data model changes over time,
   `localStorage` is persistent. Add a subject to `subjects.ts` and it's missing from old
   states — without a merge, `book.value['f07']` would be `undefined` and the view would crash.

   ```ts
   const book = useLocalStorage('gradebook.grades', createGradeBook(), mergeWithSeed)
   ```

   `mergeWithSeed` lets the seed provide the **structure** and the stored state provide the
   **values** — and only accepts values that pass `isGrade`. One detail that's easy to get
   wrong: "key missing" and "value is `null`" are two different things. A missing key means the
   person is new → seed value. A stored `null` means the grade was deliberately cleared →
   `null` stays.

6. **Offer a reset.** `resetAll()` in the store (`book.value = createGradeBook()`), an
   unobtrusive link on the sign-in screen with `window.confirm`. Without it you can never get
   back to a fresh state while developing.

7. **Look at it.** Browser DevTools → *Application* → *Local Storage* → `localhost:5173`. Two
   keys, `gradebook.session` and `gradebook.grades`. Edit a value by hand into something
   broken (`{"f01": 42}`), reload, and watch `mergeWithSeed` repair it.

### Polish

One small line: the reset link sits in `text-center text-xs text-slate-500` under the card,
the button inside it `underline hover:text-slate-800`. Destructive but rare actions belong in
small print, not next to "Sign in".

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| The `localStorage` key is a string in the module | one constant per store is enough | — |
| No session expiry | a learning project with no backend | — |
| Two tabs: whichever writes last wins | `storage` events would be their own exercise | — |
| The merge only knows the grade book | there's nothing else to migrate | — |

## Review

- [ ] Sign in, reload → you're still signed in, on the same page
- [ ] Save grades, reload → the grades are still there
- [ ] In devtools, under Application → Local Storage, there are two entries
- [ ] Corrupt the value by hand (`{{{`) and reload → the app still starts
- [ ] Add a subject in `subjects.ts`, reload → it shows up empty, the rest is unchanged
- [ ] Hand-set a grade to `9` and reload → it becomes `null`, no crash
- [ ] "Reset data" returns you to the shipped state

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "feat: persist session and grades in localStorage"
```

## Further reading

- [Concepts: Composables](../concepts/09-composables.md) — composables, the generic `useLocalStorage<T>`
- `reference/src/composables/useLocalStorage.ts` — your final version
- `reference/src/stores/grades.ts` — `mergeWithSeed` near the bottom

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/12-localstorage-composable/`](../../../steps/12-localstorage-composable/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/12-localstorage-composable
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
    useLocalStorage.ts  ★ new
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
    auth.ts  ✎ changed
    grades.ts  ✎ changed
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue  ✎ changed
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

<details><summary><code>src/stores/auth.ts</code> — changed</summary>

```ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { users } from '@/data/seed'
import { toUsername } from '@/lib/strings'
import { useLocalStorage } from '@/composables/useLocalStorage'
import type { User } from '@/types/domain'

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

<details><summary><code>src/stores/grades.ts</code> — changed</summary>

```ts
import { computed } from 'vue'
import { defineStore } from 'pinia'
import { createGradeBook, students, subjects } from '@/data/seed'
import { isGrade } from '@/lib/grades'
import { useLocalStorage } from '@/composables/useLocalStorage'
import type { Grade, GradeBook, StudentId, SubjectId } from '@/types/domain'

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

  /** Back to the shipped state. */
  function resetAll(): void {
    book.value = createGradeBook()
  }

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

</details>

<details><summary><code>src/views/LoginView.vue</code> — changed</summary>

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
  // directly. It's a query parameter and therefore controlled from outside -
  // accept only a path within this app, or you've built an open redirect.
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

function resetData() {
  const confirmed = window.confirm(
    'All recorded assessments will be restored to their shipped state. Continue?',
  )
  if (confirmed) gradesStore.resetAll()
}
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

    <p class="mt-6 text-center text-xs text-slate-500">
      All assessments live in this browser only.
      <button type="button" class="underline hover:text-slate-800" @click="resetData">
        Reset demo data
      </button>
    </p>
  </div>
</template>
```

</details>

<!-- listing:end -->
