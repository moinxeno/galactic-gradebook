# Kapitel 08 — Die echte Anmeldung

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Pinia](../konzepte/08-pinia.md)

## Wo du stehst

Der Login-Bildschirm funktioniert als Ablauf, prüft aber nichts. Der State ist ein loser `ref`
in `src/session.ts`.

## Was dazukommt

Pinia, ein `auth`-Store und eine Prüfung gegen die Stammdaten. Dazu die zweite Rolle: Bisher gab
es nur Lehrende, jetzt gibt es auch Lernende.

```mermaid
flowchart TD
  main["main.ts<br/>+ createPinia()"] --> App["App.vue"]
  Login["views/LoginView.vue"] --> Auth["+ stores/auth.ts"]
  Auth --> Seed["data/seed.ts<br/>+ lecturers, users"]
  Auth --> Strings["+ lib/strings.ts"]
  classDef new stroke-width:3px
  class Auth,Strings new
```

## Der Weg

1. **Die Stammdaten erweitern.** `src/data/lecturers.ts` mit **einer** lehrenden Person (Yoda)
   und die Rolle in `types/domain.ts`. `firstName` und `lastName` ziehen in ein gemeinsames
   `Person`:

   ```ts
   export type Role = 'lecturer' | 'student'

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

   /** Discriminated union - the `role` field enables narrowing. */
   export type User = Student | Lecturer
   ```

   Dazu die beiden Type Guards `isStudent(user)` und `isLecturer(user)`. `students.ts` ergänzt
   in seinem `map` ein `role: 'student'`. In `seed.ts` kommt
   `users: readonly User[] = [...LECTURERS, ...STUDENTS]` dazu — die Anmeldung durchsucht
   **eine** Liste.

2. **`src/lib/strings.ts`** mit `toUsername(lastName)`: Kleinbuchstaben, `ä→ae`, `ß→ss`, dann
   Akzente über `normalize('NFD')` entfernen. Aus `Sabé` wird `sabe`. Und `fullName(person)`, das
   `Yoda Yoda` zu `Yoda` zusammenfasst — Mononyme gibt es auch in der echten Welt.

3. **`npm install pinia`** (eine Laufzeitabhängigkeit, also ohne `-D`), dann
   `app.use(createPinia())` in `main.ts`, **vor** `app.use(router)`. Die Reihenfolge zählt ab
   Kapitel 09, wenn der Guard des Routers einen Store benutzt.

4. **`src/stores/auth.ts`** als Setup-Store — die Funktion ist gebaut wie ein `<script setup>`:
   `ref`s sind State, `computed`s sind Getter, normale Funktionen sind Actions.

   ```ts
   export const useAuthStore = defineStore('auth', () => {
     /** Only the ID, not the whole user object. */
     const currentUserId = ref<string | null>(null)
     const error = ref<string | null>(null)

     /** Read fresh from the master data every time - a single source of truth. */
     const currentUser = computed<User | null>(() =>
       currentUserId.value === null
         ? null
         : (users.find((u) => u.id === currentUserId.value) ?? null),
     )

     const isAuthenticated = computed(() => currentUser.value !== null)
     const role = computed(() => currentUser.value?.role ?? null)

     function login(username: string, password: string): boolean {
       const normalized = toUsername(username)
       const match = users.find((user) => toUsername(user.lastName) === normalized)

       // Same message in both cases: don't reveal which part was wrong.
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

     return { currentUserId, currentUser, error, isAuthenticated, role, login, logout }
   })
   ```

   > **Das ist keine echte Authentifizierung.** Benutzername und Passwort sind beide der
   > Nachname, geprüft im Browser. Eine Lernübung — echte Anmeldung passiert auf dem Server
   > gegen gehashte Passwörter. Schreib diesen Vorbehalt als Kommentar in die Datei, damit die
   > Einschränkung später nicht still zum Feature wird.

   Warum nur die ID im State steht und `currentUser` abgeleitet wird: Das ganze Objekt zu
   speichern ergäbe eine zweite Quelle der Wahrheit, die nach jeder Datenänderung veraltet.

   Und warum `login` `false` zurückgibt, statt zu werfen: Ein falsches Passwort ist ein normales
   Ergebnis, keine Ausnahme.

   Im Listing stehen noch drei kleine Teile: `isLecturer`, `isStudent` und `clearError()`.

5. **`LoginView` umbauen:** `auth.login(username, password)`, bei `false` das Passwortfeld
   leeren und `error` anzeigen, bei `true` weiternavigieren. Tippen im Benutzernamenfeld ruft
   `auth.clearError()` auf, damit die alte Meldung verschwindet. Der Abmelde-Button in `App.vue`
   ruft jetzt `auth.logout()` auf und prüft `auth.isAuthenticated`. Lösch `src/session.ts`.

6. **Eine Zugangsliste anbieten.** Niemand errät zehn Nachnamen. Bau eine aufklappbare Liste
   aller Zugänge, bei der ein Klick beide Felder füllt — ein `ref(false)`, umgeschaltet von
   einem Button, die Liste hinter `v-if`. `seed.ts` bekommt dafür `accessEntries()`, das
   **Rohdaten** liefert (`{ id, name, login, isLecturer }`), keinen fertigen Anzeigetext — der
   hängt von der Sprache ab und gehört in die View. `name` benutzt `fullName`, `login` benutzt
   `toUsername`.

7. **`storeToRefs` benutzen**, sobald du State aus dem Store destrukturierst:
   `const { error } = storeToRefs(auth)`. Ohne geht die Reaktivität verloren. Actions dagegen
   destrukturierst du ganz normal.

### Feinschliff

- Der Fehlerzustand des Passwortfelds:
  `:class="error ? 'border-red-500' : 'border-slate-300'"` plus eine Meldung `text-sm text-red-600`
  darunter. Farbe allein reicht nicht — die Meldung sagt, *was* falsch ist.
- Die Zugangsliste benutzt wieder `divide-y`; die Login-Namen stehen in
  `<code class="font-mono text-xs">` — Festbreitenschrift sagt „genau das eintippen".

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Klartext-Passwort, im Browser geprüft | ein Lernprojekt ohne Backend — bleibt so, aber kommentiert | — |
| Die Rolle ändert die Ansicht noch nicht | die Ansicht der Lernenden gibt es noch nicht | [Kapitel 13](13-student-dashboard.md) |
| Geschützte URLs sind noch offen | Guards sind das nächste Kapitel | [Kapitel 09](09-router-guards.md) |
| Beim Reload bist du abgemeldet | `useLocalStorage` kommt später | [Kapitel 12](12-localstorage-composable.md) |
| Alle Personen in einem Topf | ohne Akademien gibt es nichts zu trennen | [Kapitel 15](15-vier-akademien.md) |
| `users.find(...)` von Hand | eine `Collection<T>` lohnt erst, wenn gefiltert wird | [Kapitel 15](15-vier-akademien.md) |

## Review

- [ ] `tano` / `tano` meldet an, `tano` / `wrong` nicht
- [ ] Bei einem Fehler steht eine Meldung am Feld, und das Passwort ist geleert
- [ ] Die Meldung für einen unbekannten Benutzernamen ist **dieselbe** wie für ein falsches
      Passwort
- [ ] Ein Klick auf einen Eintrag der Zugangsliste füllt beide Felder
- [ ] `sabe` funktioniert als Login für `Sabé`
- [ ] Die Vue DevTools zeigen den `auth`-Store mit `currentUserId`
- [ ] `npm run type-check` ist sauber — die Union `User` zwingt dich an ein, zwei Stellen zu
      einer Fallunterscheidung, und das ist Absicht

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: Anmeldung gegen die Stammdaten mit Pinia"
```

## Zum Nachlesen

- [Konzepte: Pinia](../konzepte/08-pinia.md) — Setup-Stores, `storeToRefs`
- [Konzepte: Domänenmodell](../konzepte/06-domaenenmodell.md#der-login-name) — `toUsername` im Detail
- `reference/src/stores/auth.ts`, `reference/src/lib/strings.ts` — dein aktueller Stand, bis auf
  `academy` und `useLocalStorage`

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/08-auth-store/`](../../../steps/08-auth-store/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/08-auth-store
```

**11 neu oder geändert, 1 gelöscht** (★ neu, ✎ geändert):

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
    lecturers.ts  ★ neu
    seed.ts  ✎ geändert
    students.ts  ✎ geändert
    subjects.ts
  lib/
    grades.ts
    strings.ts  ★ neu
  router/
    index.ts
  stores/
    auth.ts  ★ neu
  types/
    domain.ts  ✎ geändert
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue  ✎ geändert
  App.vue  ✎ geändert
  main.ts  ✎ geändert
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json  ✎ geändert  (generiert)
package.json  ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

**Gelöscht:** `src/session.ts`

<details><summary><code>src/data/lecturers.ts</code> — neu</summary>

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

<details><summary><code>src/data/seed.ts</code> — geändert</summary>

```ts
import type { Grade, GradeBook, User } from '@/types/domain'
import { fullName, toUsername } from '@/lib/strings'
import { LECTURERS } from './lecturers'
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

<details><summary><code>src/data/students.ts</code> — geändert</summary>

```ts
import type { Student } from '@/types/domain'

/**
 * Ten trainees of the Jedi Temple. More academies follow in chapter 15.
 * The login is the lowercased last name (see `toUsername` in lib/strings.ts).
 */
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
  role: 'student',
  // 2400001, 2400002, ... - padStart pads with zeros on the left.
  matriculationNumber: `24${String(index + 1).padStart(5, '0')}`,
}))
```

</details>

<details><summary><code>src/lib/strings.ts</code> — neu</summary>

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

<details><summary><code>src/stores/auth.ts</code> — neu</summary>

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

<details><summary><code>src/types/domain.ts</code> — geändert</summary>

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

/** Type guard: narrows `User` to `Student`. */
export function isStudent(user: User): user is Student {
  return user.role === 'student'
}

/** Type guard: narrows `User` to `Lecturer`. */
export function isLecturer(user: User): user is Lecturer {
  return user.role === 'lecturer'
}
```

</details>

<details><summary><code>src/views/LoginView.vue</code> — geändert</summary>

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
  </div>
</template>
```

</details>

<details><summary><code>src/App.vue</code> — geändert</summary>

```vue
<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function signOut() {
  auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
      <button
        v-if="auth.isAuthenticated"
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

<details><summary><code>src/main.ts</code> — geändert</summary>

```ts
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)

// Pinia before the router: chapter 09's route guard uses a store.
app.use(createPinia())
app.use(router)

app.mount('#app')
```

</details>

<details><summary><code>package.json</code> — geändert</summary>

```json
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
    "pinia": "^4.1.0",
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
