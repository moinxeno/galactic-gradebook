# Chapter 08 — The real sign-in

> **Time:** about 1–1.5 h
> **Concepts:** [Pinia](../concepts/08-pinia.md)

## Where you stand

The sign-in screen works as a flow, but it checks nothing. The only thing the app remembers is a
loose `ref` in `src/session.ts`.

## What's new

You add Pinia, Vue's library for state that is shared across the app, and create an `auth` store that
checks the sign-in against the master data. Along the way a second role appears. So far there have
only been instructors, and now there are trainees as well.

```mermaid
flowchart TD
  main["main.ts<br/>+ createPinia()"] --> App["App.vue"]
  Login["views/LoginView.vue"] --> Auth["+ stores/auth.ts"]
  Auth --> Seed["data/seed.ts<br/>+ lecturers, users"]
  Auth --> Strings["+ lib/strings.ts"]
  classDef new stroke-width:3px
  class Auth,Strings new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 08` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 08 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Extend the master data.** To check a sign-in, the app needs to know who exists. You
   change `src/types/domain.ts`, `src/data/students.ts` and `src/data/seed.ts`, and you create
   `src/data/lecturers.ts` with **one** instructor, Yoda. The fields that every person has,
   `firstName` and `lastName`, move into a shared `Person` type.

   Open `src/types/domain.ts` first. Right below the comment at the top of the file, before
   `Identifiable`, add the two roles:

   **✎ `src/types/domain.ts`** — changed
   <!-- from: tutorial/steps/08-auth-store/src/types/domain.ts -->
   ```ts
   /**
    * The application's domain model.
    *
    * Deliberately free of Vue: only types here, no reactivity. That keeps the
    * domain testable without a framework - and you could swap in a real backend
    * later without touching the views.
    */

   /** There are exactly two roles. A union, not a string - a typo fails at compile time. */
   export type Role = 'lecturer' | 'student'
   ```

   Further down in the same file, right after `GRADES`, there is so far an
   `interface Student extends Identifiable` with `firstName`, `lastName` and `matriculationNumber`.
   Replace that interface with the following group: `Person` gets the shared fields, `Student`
   extends it, and `Lecturer` and the union `User` are new:

   **✎ `src/types/domain.ts`**
   <!-- from: tutorial/steps/08-auth-store/src/types/domain.ts -->
   ```ts
   /** All valid grades as a runtime value - for loops and charts. */
   export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]

   export interface Person extends Identifiable {
     readonly firstName: string
     readonly lastName: string
   }

   export interface Student extends Person {
     readonly role: 'student'
     readonly matriculationNumber: string
   }

   export interface Lecturer extends Person {
     readonly role: 'lecturer'
     readonly academicTitle: string
   }

   /**
    * Discriminated union: the shared field `role` with literal types lets
    * TypeScript narrow to `Student` after `if (user.role === 'student')`.
    */
   export type User = Student | Lecturer
   ```

   At the very end of `domain.ts`, after `GradeBook`, the two type guards are added:

   **✎ `src/types/domain.ts`**
   <!-- from: tutorial/steps/08-auth-store/src/types/domain.ts -->
   ```ts
   export type StudentId = string

   /**
    * The grade matrix: subject -> trainee -> grade.
    *
    * `null` means "not assessed yet". Deliberately not `undefined` (that would be
    * indistinguishable from "key missing") and deliberately not `0` (that would be
    * a value you can accidentally do arithmetic with).
    */
   export type GradeBook = Record<SubjectId, Record<StudentId, Grade | null>>

   /** Type guard: narrows `User` to `Student`. */
   export function isStudent(user: User): user is Student {
     return user.role === 'student'
   }

   /** Type guard: narrows `User` to `Lecturer`. */
   export function isLecturer(user: User): user is Lecturer {
     return user.role === 'lecturer'
   }
   ```

   The union `User` lets code treat both kinds of people alike, while the `role` field still tells them
   apart. The two type guards `isStudent(user)` and `isLecturer(user)` are there for this. Next you create the new file `src/data/lecturers.ts`:

   **★ `src/data/lecturers.ts`** — new file
   <!-- from: tutorial/steps/08-auth-store/src/data/lecturers.ts -->
   ```ts
   import type { Lecturer } from '@/types/domain'

   /**
    * One instructor for now. The login is the lowercased last name - see
    * `toUsername` in lib/strings.ts.
    */
   export const LECTURERS = [
     {
       id: 'd01',
       firstName: 'Yoda',
       lastName: 'Yoda',
       academicTitle: 'Grand Master of the Order',
       role: 'lecturer',
     },
   ] as const satisfies readonly Lecturer[]
   ```

   Open `src/data/students.ts`. There you extend the comment above the list with the sentence about the
   login, and at the bottom, inside the `map`, add the line `role: 'student'`. The `ROSTER` list in
   between stays as it is:

   **✎ `src/data/students.ts`** — changed
   <!-- from: tutorial/steps/08-auth-store/src/data/students.ts -->
   ```ts
   import type { Student } from '@/types/domain'

   /**
    * Ten trainees of the Jedi Temple. More academies follow in chapter 15.
    * The login is the lowercased last name (see `toUsername` in lib/strings.ts).
    */
   …
     { id: 's10', firstName: 'Reva', lastName: 'Sevander' },
   ] as const satisfies readonly { id: string; firstName: string; lastName: string }[]

   export const STUDENTS = ROSTER.map<Student>((person, index) => ({
     ...person,
     role: 'student',
   ```

   Open `src/data/seed.ts`. At the very top you add the imports. After the function `sortKey` and
   before `createGradeBook` come `lecturers` and
   `users: readonly User[] = [...LECTURERS, ...STUDENTS]`, so that the sign-in has **one** list to
   search. Behind them is `accessEntries()`, which step 6 explains; it needs `fullName` and
   `toUsername` from step 2:

   **✎ `src/data/seed.ts`** — changed
   <!-- from: tutorial/steps/08-auth-store/src/data/seed.ts -->
   ```ts
   import type { Grade, GradeBook, User } from '@/types/domain'
   import { fullName, toUsername } from '@/lib/strings'
   import { LECTURERS } from './lecturers'
   …
   /**
    * By semester, and within a semester by number. One sort key instead of a
    * two-step comparator: the semester dominates, because its contribution
    * (x 1000) is always larger than anything the number can add.
    */
   export const subjects = [...SUBJECTS].sort((a, b) => sortKey(a) - sortKey(b))

   function sortKey(subject: { semester: number; id: string }): number {
     return subject.semester * 1000 + Number(subject.id.slice(1))
   }

   export const lecturers = [...LECTURERS]

   /** Everyone in one list - sign-in searches here. */
   export const users: readonly User[] = [...LECTURERS, ...STUDENTS]

   /** A selectable account on the sign-in screen. */
   export interface AccessEntry {
     readonly id: string
     /** "Ahsoka Tano" - the name, nothing else. */
     readonly name: string
     /** The username that gets filled in. NOT the same as `name`. */
     readonly login: string
     readonly isLecturer: boolean
   }

   /**
    * Every account: the instructor first, then the trainees alphabetically.
    *
    * Deliberately returns **raw data**, not a finished display string. Something
    * like "Yoda (Grand Master)" depends on the language and belongs in the view.
    * That keeps this function pure and testable without a component or store.
    */
   export function accessEntries(): AccessEntry[] {
     return [...lecturers, ...students].map((person) => ({
       id: person.id,
       name: fullName(person),
       login: toUsername(person.lastName),
       isLecturer: person.role === 'lecturer',
     }))
   }
   ```

2. **Create `src/lib/strings.ts`.** Names are not always easy to type, so the function
   `toUsername(lastName)` turns a last name into a login name. It converts to lowercase, replaces
   characters such as `ä` with `ae` and `ß` with `ss`, and removes accents with `normalize('NFD')`.
   The name `Sabé`, for example, becomes `sabe`. The same file gets `fullName(person)`, which shows `Yoda` instead of `Yoda Yoda`, because people with a single name exist in the real world too:

   **★ `src/lib/strings.ts`** — new file
   <!-- from: tutorial/steps/08-auth-store/src/lib/strings.ts -->
   ```ts
   /** Umlauts must be replaced before the accent normalisation - "ü" would become "u". */
   const GERMAN_REPLACEMENTS: Record<string, string> = {
     ä: 'ae',
     ö: 'oe',
     ü: 'ue',
     ß: 'ss',
   }

   /**
    * Turns a last name into the login name.
    *
    *   toUsername('Müller')  -> 'mueller'
    *   toUsername('Groß')    -> 'gross'
    *   toUsername("O'Brien") -> 'obrien'
    *
    * Why the two steps:
    * 1. Replace the German special cases explicitly (ü -> ue, not u).
    * 2. `normalize('NFD')` splits the remaining accented letters into base letter
    *    plus combining mark (é -> e + ´), then the accent range U+0300..U+036F is
    *    thrown away.
    */
   export function toUsername(lastName: string): string {
     return lastName
       .toLowerCase()
       .replace(/[äöüß]/g, (char) => GERMAN_REPLACEMENTS[char] ?? char)
       .normalize('NFD')
       .replace(/[̀-ͯ]/g, '')
       .replace(/[^a-z0-9]/g, '')
   }

   /**
    * The full name for display: "Ahsoka Tano".
    *
    * Not everyone has two names. Yoda and Maul carry the same first and last
    * name in the master data, because the data model demands both - without
    * this check the UI would read "Yoda Yoda".
    *
    * That's not a Star Wars quirk: mononyms exist in the real world just as well,
    * and assumptions about names are one of the most common sources of bugs.
    */
   export function fullName(person: { firstName: string; lastName: string }): string {
     if (person.firstName === person.lastName) return person.lastName
     return `${person.firstName} ${person.lastName}`
   }
   ```

3. **Install Pinia** with `npm install pinia`. It is part of the application that runs in the browser,
   so you leave out `-D`. Then add `app.use(createPinia())` in `main.ts`, **before**
   `app.use(router)`. The order will matter in chapter 09, when the router needs to ask a store who is signed in.

   Open `src/main.ts`. The `createPinia` import goes with the other imports, and
   `app.use(createPinia())` comes right after `const app = createApp(App)`, before the router:

   **✎ `src/main.ts`** — changed
   <!-- from: tutorial/steps/08-auth-store/src/main.ts -->
   ```ts
   import './assets/main.css'

   import { createApp } from 'vue'
   import { createPinia } from 'pinia'

   import App from './App.vue'
   import router from './router'

   const app = createApp(App)

   // Pinia before the router: chapter 09's route guard uses a store.
   app.use(createPinia())
   ```

4. **Write `src/stores/auth.ts`.** We use a so-called setup store, which reads much like a
   `<script setup>` block: a `ref` holds state, a `computed` derives a value from it, and a plain
   function changes it.

   **★ `src/stores/auth.ts`** — new file
   <!-- from: tutorial/steps/08-auth-store/src/stores/auth.ts -->
   ```ts
   import { computed, ref } from 'vue'
   import { defineStore } from 'pinia'
   import { users } from '@/data/seed'
   import { toUsername } from '@/lib/strings'
   import type { User } from '@/types/domain'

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
     /** Only the ID, not the whole user object. */
     const currentUserId = ref<string | null>(null)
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

   > **This is not real authentication.** The username and the password are both the last name, and
   > the check runs in the browser, where anyone can read it. It is an exercise. A real sign-in is
   > checked on a server against hashed passwords. Write this warning as a comment into the file, so
   > that the limitation is never mistaken for a feature later on.

   Two decisions in this code deserve an explanation. First, only the ID is stored, and `currentUser`
   is derived from it. If we stored the whole user object, we would have a second copy of the person's
   data that becomes outdated as soon as the master data changes. Second, `login` returns `false`
   instead of throwing an error, because a wrong password is a normal outcome and not an exceptional
   one.

   The file also contains `isLecturer`, `isStudent` and `clearError()`, which the views use.

5. **Rework `LoginView`.** Call `auth.login(username, password)`. If it returns `false`, clear the
   password field and show the `error` message; if it returns `true`, navigate onwards. Typing in the
   username field should call `auth.clearError()`, so that an old message does not linger while the
   user is correcting their input.

   Open `src/views/LoginView.vue`. In the `<script setup>` block you replace the import of
   `@/session` with the imports from the block below, create `auth` and `error`, rebuild
   `handleSubmit`, and add `pickLogin`. In the template you add a hint under the heading, `placeholder`
   and `@input` on the username field, `:class` and the error message on the password field, and under
   the form the list of accounts from step 6. What the block does not show (`…`) stays as it is:

   **✎ `src/views/LoginView.vue`** — changed
   <!-- from: tutorial/steps/08-auth-store/src/views/LoginView.vue -->
   ```vue
   <script setup lang="ts">
   import { ref } from 'vue'
   import { useRouter } from 'vue-router'
   import { storeToRefs } from 'pinia'
   import { accessEntries } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'

   const auth = useAuthStore()
   const router = useRouter()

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
     // The role doesn't change the destination yet - chapter 09 does that.
     router.push({ name: 'lecturer-subjects' })
   }

   /** Copies an account from the list into both fields. */
   function pickLogin(login: string) {
     username.value = login
     password.value = login
     auth.clearError()
     accountsOpen.value = false
   }
   </script>

   <template>
     <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
       <h2 class="text-xl font-semibold">Sign in</h2>
       <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>
   …
           Username
           <input
             v-model="username"
             autocomplete="username"
             placeholder="e.g. yoda"
             class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
             @input="auth.clearError()"
   …
           <input
             v-model="password"
             type="password"
             autocomplete="current-password"
             class="mt-1 block w-full rounded border px-3 py-2"
             :class="error ? 'border-red-500' : 'border-slate-300'"
           />
         </label>
         <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
   …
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
     </div>
   ```

   Then open `src/App.vue`. In the script, replace the import of `isAuthenticated` from `@/session`
   with the store and call `auth.logout()` in `signOut()`. In the template, the sign-out button now
   checks `auth.isAuthenticated`. Finally you can delete `src/session.ts`:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/08-auth-store/src/App.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterView, useRouter } from 'vue-router'
   import { useAuthStore } from '@/stores/auth'

   const auth = useAuthStore()
   const router = useRouter()

   function signOut() {
     auth.logout()
   …
     <main class="mx-auto max-w-3xl space-y-6 p-8">
       <div class="flex items-center justify-between">
         <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
         <button
           v-if="auth.isAuthenticated"
   ```

6. **Offer a list of accounts.** Nobody can guess ten last names, so build a collapsible list of all
   accounts in which a click fills both fields. A `ref(false)` that a button toggles, with the list
   behind `v-if`, is enough. For this, `seed.ts` got `accessEntries()` in step 1, which returns **raw data**
   (`{ id, name, login, isLecturer }`) rather than a finished piece of text. How such a line is worded
   depends on the language and is therefore the view's business. The `name` is built with `fullName`
   and the `login` with `toUsername`.

7. **Use `storeToRefs` when you take state out of the store,** for example
   `const { error } = storeToRefs(auth)`. If you destructure the store directly, you copy the current
   value and lose the connection to later changes. Functions, on the other hand, can be destructured as usual.

   **Try it:** sign in with `yoda` as username and password, then with `Yoda`, then with a wrong
   password. Next, in `LoginView.vue` change `const { error } = storeToRefs(auth)` to
   `const { error } = auth` and try the wrong password again. Does the message still appear? Put
   `storeToRefs` back afterwards.

### Polish

The password field now needs an error state. Its border changes with
`:class="error ? 'border-red-500' : 'border-slate-300'"`, and a message in `text-sm text-red-600`
appears below it. Colour alone would not be enough, because the message is what tells the user *what*
went wrong. The account list reuses `divide-y`, and the login names are set in
`<code class="font-mono text-xs">`, since a fixed-width font suggests "type exactly this".

## What's still simplified

The sign-in checks real data now, with the following limitations.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| A plain-text password is checked in the browser. | This is a learning project without a backend. It stays this way, but it is documented in a comment. | — |
| The role does not change what you see yet. | There is no view for trainees. | [Chapter 13](13-trainee-dashboard.md) |
| Protected URLs are still open. | Guards are the next chapter. | [Chapter 09](09-router-guards.md) |
| A reload signs you out. | Saving the session comes later. | [Chapter 12](12-localstorage-composable.md) |
| All users are in one big list. | Without academies there is nothing to separate. | [Chapter 15](15-four-academies.md) |
| The store searches with `users.find(...)`. | A collection class only pays off once we filter. | [Chapter 15](15-four-academies.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] Signing in with `tano` / `tano` works, and `tano` / `wrong` is rejected.
- [ ] After a failed attempt, a message appears at the field and the password is cleared.
- [ ] An unknown username produces **the same** message as a wrong password.
- [ ] Clicking an entry in the list of accounts fills in both fields.
- [ ] `toUsername('Sabé')` returns `'sabe'`. None of the current accounts has an accent yet, but one
      will in chapter 15.
- [ ] The Vue DevTools show the `auth` store with its `currentUserId`.
- [ ] `npm run type-check` finishes without errors. The `User` union will make you distinguish the two
      roles in one or two places, and that is intended.
- [ ] `toUsername('Müller')` returns `'mueller'`.
- [ ] Pressing Enter in the password field signs you in.

## Commit

The app now knows who is signed in, so save this state.

```bash
git add -A && git commit -m "feat: sign-in against the master data with Pinia"
```

## Further reading

- [Concepts: Pinia](../concepts/08-pinia.md) explains setup stores and `storeToRefs`.
- [Concepts: Domain model](../concepts/06-domain-model.md#the-login-name) looks at `toUsername` in
  detail.
- `reference/src/stores/auth.ts` and `reference/src/lib/strings.ts` correspond to your current state,
  apart from the academy and the saving of data, which come later.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/08-auth-store/`](../../steps/08-auth-store/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 08
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/08-auth-store
```

**11 new or changed, 1 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue
    StatTile.vue
  data/
    lecturers.ts ............     ★ new
    seed.ts ................. ✎ changed
    students.ts ............. ✎ changed
    subjects.ts
  lib/
    grades.ts
    strings.ts ..............     ★ new
  router/
    index.ts
  stores/
    auth.ts .................     ★ new
  types/
    domain.ts ............... ✎ changed
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue ........... ✎ changed
  App.vue ................... ✎ changed
  main.ts ................... ✎ changed
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json ........... ✎ changed  (generated)
package.json ................ ✎ changed
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

**Deleted:** `src/session.ts`

<details><summary><code>src/data/lecturers.ts</code> — new</summary>

```ts
import type { Lecturer } from '@/types/domain'

/**
 * One instructor for now. The login is the lowercased last name - see
 * `toUsername` in lib/strings.ts.
 */
export const LECTURERS = [
  {
    id: 'd01',
    firstName: 'Yoda',
    lastName: 'Yoda',
    academicTitle: 'Grand Master of the Order',
    role: 'lecturer',
  },
] as const satisfies readonly Lecturer[]
```

</details>

<details open><summary><code>src/data/seed.ts</code> — changed</summary>

```diff
-import type { Grade, GradeBook } from '@/types/domain'
+import type { Grade, GradeBook, User } from '@/types/domain'
+import { fullName, toUsername } from '@/lib/strings'
+import { LECTURERS } from './lecturers'
 import { STUDENTS } from './students'
 import { SUBJECTS } from './subjects'
 
 /** Alphabetical by last name. The prefilled grades below follow this order. */
 export const students = [...STUDENTS].sort((a, b) => a.lastName.localeCompare(b.lastName, 'en'))
 
 /**
  * By semester, and within a semester by number. One sort key instead of a
  * two-step comparator: the semester dominates, because its contribution
  * (x 1000) is always larger than anything the number can add.
  */
 export const subjects = [...SUBJECTS].sort((a, b) => sortKey(a) - sortKey(b))
 
 function sortKey(subject: { semester: number; id: string }): number {
   return subject.semester * 1000 + Number(subject.id.slice(1))
+}
+
+export const lecturers = [...LECTURERS]
+
+/** Everyone in one list - sign-in searches here. */
+export const users: readonly User[] = [...LECTURERS, ...STUDENTS]
+
+/** A selectable account on the sign-in screen. */
+export interface AccessEntry {
+  readonly id: string
+  /** "Ahsoka Tano" - the name, nothing else. */
+  readonly name: string
+  /** The username that gets filled in. NOT the same as `name`. */
+  readonly login: string
+  readonly isLecturer: boolean
+}
+
+/**
+ * Every account: the instructor first, then the trainees alphabetically.
+ *
+ * Deliberately returns **raw data**, not a finished display string. Something
+ * like "Yoda (Grand Master)" depends on the language and belongs in the view.
+ * That keeps this function pure and testable without a component or store.
+ */
+export function accessEntries(): AccessEntry[] {
+  return [...lecturers, ...students].map((person) => ({
+    id: person.id,
+    name: fullName(person),
+    login: toUsername(person.lastName),
+    isLecturer: person.role === 'lecturer',
+  }))
 }
 
 /** Two subjects are fully graded, four still empty - otherwise there's nothing to see. */
 const PREFILLED: Partial<Record<string, readonly Grade[]>> = {
   f01: [2, 3, 1, 2, 4, 2, 3, 1, 3, 2],
   f04: [3, 2, 2, 4, 3, 1, 2, 3, 5, 3],
 }
 
 /**
  * Builds the grade matrix.
  *
  * A function, not a constant: every call returns a fresh object. Were it an
  * exported constant, a store and the tests would later share the same
  * reference, and one test would influence the next.
  */
 export function createGradeBook(): GradeBook {
   const book: GradeBook = {}
 
   for (const subject of subjects) {
     const prefilled = PREFILLED[subject.id]
     const row: Record<string, Grade | null> = {}
 
     students.forEach((student, index) => {
       row[student.id] = prefilled?.[index] ?? null
     })
 
     book[subject.id] = row
   }
 
   return book
 }
```

</details>

<details open><summary><code>src/data/students.ts</code> — changed</summary>

```diff
 import type { Student } from '@/types/domain'
 
-/** Ten trainees of the Jedi Temple. More academies follow in chapter 15. */
+/**
+ * Ten trainees of the Jedi Temple. More academies follow in chapter 15.
+ * The login is the lowercased last name (see `toUsername` in lib/strings.ts).
+ */
 const ROSTER = [
   { id: 's01', firstName: 'Ahsoka', lastName: 'Tano' },
   { id: 's02', firstName: 'Kanan', lastName: 'Jarrus' },
   { id: 's03', firstName: 'Barriss', lastName: 'Offee' },
   { id: 's04', firstName: 'Ezra', lastName: 'Bridger' },
   { id: 's05', firstName: 'Cal', lastName: 'Kestis' },
   { id: 's06', firstName: 'Quinlan', lastName: 'Vos' },
   { id: 's07', firstName: 'Depa', lastName: 'Billaba' },
   { id: 's08', firstName: 'Luminara', lastName: 'Unduli' },
   { id: 's09', firstName: 'Bastila', lastName: 'Shan' },
   { id: 's10', firstName: 'Reva', lastName: 'Sevander' },
 ] as const satisfies readonly { id: string; firstName: string; lastName: string }[]
 
 export const STUDENTS = ROSTER.map<Student>((person, index) => ({
   ...person,
+  role: 'student',
   // 2400001, 2400002, ... - padStart pads with zeros on the left.
   matriculationNumber: `24${String(index + 1).padStart(5, '0')}`,
 }))
```

</details>

<details><summary><code>src/lib/strings.ts</code> — new</summary>

```ts
/** Umlauts must be replaced before the accent normalisation - "ü" would become "u". */
const GERMAN_REPLACEMENTS: Record<string, string> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  ß: 'ss',
}

/**
 * Turns a last name into the login name.
 *
 *   toUsername('Müller')  -> 'mueller'
 *   toUsername('Groß')    -> 'gross'
 *   toUsername("O'Brien") -> 'obrien'
 *
 * Why the two steps:
 * 1. Replace the German special cases explicitly (ü -> ue, not u).
 * 2. `normalize('NFD')` splits the remaining accented letters into base letter
 *    plus combining mark (é -> e + ´), then the accent range U+0300..U+036F is
 *    thrown away.
 */
export function toUsername(lastName: string): string {
  return lastName
    .toLowerCase()
    .replace(/[äöüß]/g, (char) => GERMAN_REPLACEMENTS[char] ?? char)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

/**
 * The full name for display: "Ahsoka Tano".
 *
 * Not everyone has two names. Yoda and Maul carry the same first and last
 * name in the master data, because the data model demands both - without
 * this check the UI would read "Yoda Yoda".
 *
 * That's not a Star Wars quirk: mononyms exist in the real world just as well,
 * and assumptions about names are one of the most common sources of bugs.
 */
export function fullName(person: { firstName: string; lastName: string }): string {
  if (person.firstName === person.lastName) return person.lastName
  return `${person.firstName} ${person.lastName}`
}
```

</details>

<details><summary><code>src/stores/auth.ts</code> — new</summary>

```ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { users } from '@/data/seed'
import { toUsername } from '@/lib/strings'
import type { User } from '@/types/domain'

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
  /** Only the ID, not the whole user object. */
  const currentUserId = ref<string | null>(null)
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

<details open><summary><code>src/types/domain.ts</code> — changed</summary>

```diff
 /**
  * The application's domain model.
  *
  * Deliberately free of Vue: only types here, no reactivity. That keeps the
  * domain testable without a framework - and you could swap in a real backend
  * later without touching the views.
  */
 
+/** There are exactly two roles. A union, not a string - a typo fails at compile time. */
+export type Role = 'lecturer' | 'student'
+
 /** Anything with a stable ID. */
 export interface Identifiable {
   readonly id: string
 }
 
 /**
  * The complete range of a grade lives in the type system, not in if-cascades.
  * `const g: Grade = 6` is a compile error.
  */
 export type Grade = 1 | 2 | 3 | 4 | 5
 
 /** All valid grades as a runtime value - for loops and charts. */
 export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]
 
-export interface Student extends Identifiable {
+export interface Person extends Identifiable {
   readonly firstName: string
   readonly lastName: string
+}
+
+export interface Student extends Person {
+  readonly role: 'student'
   readonly matriculationNumber: string
 }
 
+export interface Lecturer extends Person {
+  readonly role: 'lecturer'
+  readonly academicTitle: string
+}
+
+/**
+ * Discriminated union: the shared field `role` with literal types lets
+ * TypeScript narrow to `Student` after `if (user.role === 'student')`.
+ */
+export type User = Student | Lecturer
+
 export interface Subject extends Identifiable {
   readonly name: string
   /** An identifier like a module number. */
   readonly shortName: string
   readonly semester: number
   readonly ects: number
 }
 
 export type SubjectId = string
 export type StudentId = string
 
 /**
  * The grade matrix: subject -> trainee -> grade.
  *
  * `null` means "not assessed yet". Deliberately not `undefined` (that would be
  * indistinguishable from "key missing") and deliberately not `0` (that would be
  * a value you can accidentally do arithmetic with).
  */
 export type GradeBook = Record<SubjectId, Record<StudentId, Grade | null>>
+
+/** Type guard: narrows `User` to `Student`. */
+export function isStudent(user: User): user is Student {
+  return user.role === 'student'
+}
+
+/** Type guard: narrows `User` to `Lecturer`. */
+export function isLecturer(user: User): user is Lecturer {
+  return user.role === 'lecturer'
+}
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { ref } from 'vue'
 import { useRouter } from 'vue-router'
-import { isAuthenticated } from '@/session'
+import { storeToRefs } from 'pinia'
+import { accessEntries } from '@/data/seed'
+import { useAuthStore } from '@/stores/auth'
 
+const auth = useAuthStore()
 const router = useRouter()
+
+// storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
+// value once, and the connection to the store is gone.
+const { error } = storeToRefs(auth)
+
 const username = ref('')
 const password = ref('')
+const accountsOpen = ref(false)
 
+const accounts = accessEntries()
+
 function handleSubmit() {
-  // Chapter 08 actually checks something here. For now: door's open.
-  isAuthenticated.value = true
+  if (!auth.login(username.value, password.value)) {
+    password.value = ''
+    return
+  }
+  // The role doesn't change the destination yet - chapter 09 does that.
   router.push({ name: 'lecturer-subjects' })
 }
+
+/** Copies an account from the list into both fields. */
+function pickLogin(login: string) {
+  username.value = login
+  password.value = login
+  auth.clearError()
+  accountsOpen.value = false
+}
 </script>
 
 <template>
   <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
     <h2 class="text-xl font-semibold">Sign in</h2>
+    <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>
 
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
+          placeholder="e.g. yoda"
           class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
+          @input="auth.clearError()"
         />
       </label>
       <label class="block text-sm font-medium">
         Password
         <input
           v-model="password"
           type="password"
           autocomplete="current-password"
-          class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
+          class="mt-1 block w-full rounded border px-3 py-2"
+          :class="error ? 'border-red-500' : 'border-slate-300'"
         />
       </label>
+      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
       <button
         type="submit"
         class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
       >
         Sign in
       </button>
     </form>
+
+    <div class="mt-4 border-t border-slate-200 pt-4">
+      <button
+        type="button"
+        class="text-sm text-sky-700 hover:underline"
+        :aria-expanded="accountsOpen"
+        @click="accountsOpen = !accountsOpen"
+      >
+        {{ accountsOpen ? 'Hide accounts' : 'Show accounts' }}
+      </button>
+
+      <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
+        <li v-for="entry in accounts" :key="entry.id">
+          <button
+            type="button"
+            class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
+            @click="pickLogin(entry.login)"
+          >
+            <span :class="entry.isLecturer && 'font-medium'">
+              {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
+            </span>
+            <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
+          </button>
+        </li>
+      </ul>
+    </div>
   </div>
 </template>
```

</details>

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { RouterView, useRouter } from 'vue-router'
-import { isAuthenticated } from '@/session'
+import { useAuthStore } from '@/stores/auth'
 
+const auth = useAuthStore()
 const router = useRouter()
 
 function signOut() {
-  isAuthenticated.value = false
+  auth.logout()
   router.push({ name: 'login' })
 }
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
     <div class="flex items-center justify-between">
       <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
       <button
-        v-if="isAuthenticated"
+        v-if="auth.isAuthenticated"
         type="button"
         class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
         @click="signOut"
       >
         Sign out
       </button>
     </div>
     <!-- The router renders the view that matches the URL here. -->
     <RouterView />
   </main>
 </template>
```

</details>

<details open><summary><code>src/main.ts</code> — changed</summary>

```diff
 import './assets/main.css'
 
 import { createApp } from 'vue'
+import { createPinia } from 'pinia'
 
 import App from './App.vue'
 import router from './router'
 
 const app = createApp(App)
 
+// Pinia before the router: chapter 09's route guard uses a store.
+app.use(createPinia())
 app.use(router)
 
 app.mount('#app')
```

</details>

<details open><summary><code>package.json</code> — changed</summary>

```diff
 {
   "name": "my-gradebook",
   "private": true,
   "version": "0.0.0",
   "type": "module",
   "scripts": {
     "dev": "vite",
     "build": "vue-tsc -b && vite build",
     "preview": "vite preview",
     "type-check": "vue-tsc --build",
     "lint": "run-s \"lint:*\"",
     "lint:oxlint": "oxlint . --fix",
     "lint:eslint": "eslint . --fix --cache",
     "format": "prettier --write --experimental-cli src/"
   },
   "dependencies": {
+    "pinia": "^4.1.0",
     "vue": "^3.5.46",
     "vue-router": "^5.6.1"
   },
   "devDependencies": {
     "@tailwindcss/vite": "^4.3.5",
     "@types/node": "^26.6.6",
     "@vitejs/plugin-vue": "^6.0.11",
     "@vue/eslint-config-typescript": "^14.9.0",
     "@vue/tsconfig": "^0.9.1",
     "eslint": "^10.16.0",
     "eslint-config-prettier": "^10.1.9",
     "eslint-plugin-oxlint": "^1.97.0",
     "eslint-plugin-vue": "^10.13.0",
     "jiti": "^2.7.0",
     "npm-run-all2": "^9.1.0",
     "oxlint": "^1.97.0",
     "prettier": "^3.10.2",
     "tailwindcss": "^4.3.5",
     "typescript": "~6.0.3",
     "vite": "^8.4.0",
     "vite-plugin-vue-devtools": "^8.2.1",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<!-- listing:end -->
