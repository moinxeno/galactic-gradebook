# Kapitel 13 — Die Ansicht der Lernenden

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Ansicht der Lernenden](../konzepte/11-studierenden-view.md)

## Wo du stehst

Die Seite der Lehrenden steht und überlebt den Reload. Wer sich als Lernende Person anmeldet,
landet aber noch in der Fächerliste der Lehrenden — die zweite Rolle hat noch keine eigene
Ansicht.

## Was dazukommt

Ein Dashboard mit **den eigenen** Noten über alle Fächer, und endlich entscheidet die Rolle, wo
du nach der Anmeldung landest.

```mermaid
flowchart TD
  Router["router/index.ts<br/>+ /student/grades"] --> Dash["+ views/student/DashboardView.vue"]
  Dash --> Grades["stores/grades.ts<br/>+ gradesForStudent()"]
  Dash --> Auth["stores/auth.ts"]
  Dash --> Badge["GradeBadge.vue"]
  Dash --> Empty["+ components/EmptyState.vue"]
  classDef new stroke-width:3px
  class Dash,Empty new
```

## Der Weg

1. **`gradesForStudent(studentId)` im Store** — jedes Fach mit der eigenen Note daran:

   ```ts
   export interface StudentGradeRow {
     subject: Subject
     grade: Grade | null
   }
   ```

   Ein eigener Typ statt eines anonymen Objekts, weil die View ihn im `v-for` braucht und du ihn
   in [Kapitel 19](19-tests-vitest.md) testen willst.

2. **`views/student/DashboardView.vue`** mit der Route `/student/grades`, benannt
   `student-dashboard`, und `meta: { role: 'student' }`. `homeRouteFor` aus
   [Kapitel 09](09-router-guards.md) hat Lernende bisher auf `not-found` geschickt; jetzt
   liefert es für beide Rollen etwas Sinnvolles:

   ```ts
   return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }
   ```

3. **Die Person kommt aus dem Store, nicht aus der URL.** Das ist die wichtige Entscheidung in
   diesem Kapitel:

   ```ts
   const rows = computed(() => {
     const user = currentUser.value
     if (user === null) return []
     return gradesStore.gradesForStudent(user.id)
   })
   ```

   Wäre die Route stattdessen `/student/grades/:studentId`, könnte eine fremde ID in der
   Adresszeile die Noten anderer lesen. Was nie aus der URL kommt, lässt sich auch nicht
   manipulieren.

   `currentUser` kann theoretisch `null` sein — praktisch schließt der Guard das aus, aber der
   Compiler weiß das nicht. Behandle den Fall sauber, statt ihn mit `!` wegzudrücken.

4. **Kennzahlen oben:** drei `StatTile` — eigener Durchschnitt, bewertete Fächer als `3 / 6`,
   noch offene Fächer. Vorerst von Hand mit `average` und `gradedCount` aus `lib/grades.ts`
   gerechnet.

5. **`components/EmptyState.vue`** für den Fall, dass noch nichts bewertet ist — Props `title`
   und optional `description`, dazu ein Default-Slot für eine Aktion. Eine leere Tabelle sieht
   aus wie ein Bug; ein Satz, der sagt, was los ist, nicht.

6. **`AppNav` kennt die Rolle.** Ein `RouterLink`, dessen Ziel von `isLecturer` aus dem
   Auth-Store abhängt: Lehrende bekommen „Subjects", Lernende „My assessments". `active-class`
   gestaltet den Link, solange seine Route aktiv ist — der Router setzt die Klasse, du führst
   nicht selbst Buch darüber.

### Feinschliff

Die Tabelle sitzt in einer weißen Karte: `rounded-lg border border-slate-200 bg-white`.
Kopfzellen `px-4 py-2 font-medium`, Zeilen im Körper getrennt mit
`divide-y divide-slate-200` am `<tbody>` — eine Klasse am Elternelement statt eines Rahmens an
jeder Zeile. Der aktive Navigationslink bekommt über `active-class`
`bg-slate-100 font-medium text-slate-900`.

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Kein Klassenspiegel | das ist das nächste Kapitel | [Kapitel 14](14-klassenspiegel-chart.md) |
| Kennzahlen von Hand gerechnet | `useGradeStats` kommt gleich | [Kapitel 14](14-klassenspiegel-chart.md) |
| Alle Lernenden sehen alle sechs Fächer | es gibt nur eine Akademie | [Kapitel 15](15-vier-akademien.md) |
| Die Notenbezeichnung („good") fehlt | sie kommt mit der Statistik | [Kapitel 14](14-klassenspiegel-chart.md) |

## Review

- [ ] `tano` / `tano` landet nach der Anmeldung auf `/student/grades`
- [ ] `yoda` / `yoda` landet weiterhin auf `/lecturer/subjects`
- [ ] Das Dashboard zeigt sechs Fächer, zwei davon benotet
- [ ] `/lecturer/subjects` als Lernende Person aufrufen → zurück aufs eigene Dashboard
- [ ] Als Lehrende Person eine Note speichern, abmelden, als Lernende Person anmelden → die Note
      ist da
- [ ] Alle Noten leeren → `EmptyState` statt einer leeren Tabelle

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: Dashboard mit den eigenen Noten"
```

## Zum Nachlesen

- [Konzepte: Ansicht der Lernenden](../konzepte/11-studierenden-view.md) — die Sicht der Lernenden
- `reference/src/views/student/DashboardView.vue`

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/13-trainee-dashboard/`](../../../steps/13-trainee-dashboard/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/13-trainee-dashboard
```

**5 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue  ✎ geändert
    EmptyState.vue  ★ neu
    GradeBadge.vue
    GradeInput.vue
    StatTile.vue
  composables/
    useLocalStorage.ts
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
    index.ts  ✎ geändert
  stores/
    auth.ts
    grades.ts  ✎ geändert
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    student/
      DashboardView.vue  ★ neu
    LoginView.vue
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
package-lock.json  (generiert)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

<details><summary><code>src/components/AppNav.vue</code> — geändert</summary>

```vue
<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

// storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
// the value once, and the navigation would never update.
const { currentUser, isLecturer } = storeToRefs(auth)

function handleLogout() {
  auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <header class="border-b border-slate-200 bg-white">
    <div class="mx-auto flex max-w-3xl items-center gap-6 px-8 py-3">
      <RouterLink :to="{ name: 'home' }" class="font-semibold text-slate-800">
        Galactic Gradebook
      </RouterLink>

      <!-- One link per role. `active-class` applies while the route matches. -->
      <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
        <RouterLink
          :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
          class="rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100"
          active-class="bg-slate-100 font-medium text-slate-900"
        >
          {{ isLecturer ? 'Subjects' : 'My assessments' }}
        </RouterLink>
      </nav>

      <div v-if="currentUser" class="ml-auto flex items-center gap-3">
        <span class="text-sm text-slate-500">Hello {{ currentUser.firstName }}</span>
        <button
          type="button"
          class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
          @click="handleLogout"
        >
          Sign out
        </button>
      </div>
    </div>
  </header>
</template>
```

</details>

<details><summary><code>src/components/EmptyState.vue</code> — neu</summary>

```vue
<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="px-4 py-12 text-center">
    <p class="text-sm font-medium text-slate-800">{{ title }}</p>
    <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-slate-500">
      {{ description }}
    </p>
    <!-- Room for an action, e.g. a link back. Empty if nobody fills it. -->
    <div class="mt-4">
      <slot />
    </div>
  </div>
</template>
```

</details>

<details><summary><code>src/router/index.ts</code> — geändert</summary>

```ts
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import type { Role } from '@/types/domain'

/**
 * Declaration merging: TypeScript lets you extend an interface from a foreign
 * module. That makes `meta` type-safe - `meta: { rolle: 'x' }` is now a compile
 * error instead of a silent bug.
 */
declare module 'vue-router' {
  interface RouteMeta {
    /** Reachable without signing in. */
    public?: boolean
    /** Only reachable for this role. */
    role?: Role
  }
}

const router = createRouter({
  // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      // Catch-all entry: the guard below forwards depending on the role.
      path: '/',
      name: 'home',
      redirect: { name: 'login' },
    },
    {
      path: '/lecturer/subjects',
      name: 'lecturer-subjects',
      // `() => import(...)` loads the view on its first visit only - the build
      // turns it into a separate file (chapter 20 shows it).
      component: () => import('@/views/lecturer/SubjectListView.vue'),
      meta: { role: 'lecturer' },
    },
    {
      path: '/lecturer/subjects/:subjectId',
      name: 'lecturer-grade-entry',
      // `props: true` passes the route params in as props. The view never
      // calls useRoute() itself and stays testable in isolation.
      props: true,
      component: () => import('@/views/lecturer/GradeEntryView.vue'),
      meta: { role: 'lecturer' },
    },
    {
      path: '/student/grades',
      name: 'student-dashboard',
      component: () => import('@/views/student/DashboardView.vue'),
      meta: { role: 'student' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { public: true },
    },
  ],
})

/** Where a role lands after signing in. */
function homeRouteFor(role: Role) {
  return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }
}

/**
 * One global guard instead of `beforeEnter` per route: the rule ("signed in,
 * with the right role") applies to everything. Repeat it per route, and the
 * new route you forget stays unprotected.
 *
 * Return value: `true`/nothing = let through, a route object = redirect.
 */
router.beforeEach((to) => {
  // The store may only be fetched *inside* the guard - when this module is
  // imported, the Pinia instance doesn't exist yet.
  const auth = useAuthStore()

  if (!auth.isAuthenticated) {
    if (to.meta.public) return true
    // Remember the destination, so sign-in can continue straight there.
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  const role = auth.role!

  // Signed in, but on login or the catch-all entry -> to your own home route.
  if (to.name === 'login' || to.name === 'home') {
    return homeRouteFor(role)
  }

  // Wrong role -> back to your own home route instead of an error page.
  if (to.meta.role !== undefined && to.meta.role !== role) {
    return homeRouteFor(role)
  }

  return true
})

export default router
export { homeRouteFor }
```

</details>

<details><summary><code>src/stores/grades.ts</code> — geändert</summary>

```ts
import { computed } from 'vue'
import { defineStore } from 'pinia'
import { createGradeBook, students, subjects } from '@/data/seed'
import { isGrade } from '@/lib/grades'
import { useLocalStorage } from '@/composables/useLocalStorage'
import type { Grade, GradeBook, StudentId, Subject, SubjectId } from '@/types/domain'

const GRADES_KEY = 'gradebook.grades'

/** One grade per subject - the view a trainee has of themselves. */
export interface StudentGradeRow {
  subject: Subject
  grade: Grade | null
}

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

  /** Every subject with this trainee's grade. */
  function gradesForStudent(studentId: StudentId): StudentGradeRow[] {
    return subjects.map((subject) => ({
      subject,
      grade: book.value[subject.id]?.[studentId] ?? null,
    }))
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
    gradesForStudent,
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

<details><summary><code>src/views/student/DashboardView.vue</code> — neu</summary>

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { average, formatAverage, gradedCount } from '@/lib/grades'
import EmptyState from '@/components/EmptyState.vue'
import GradeBadge from '@/components/GradeBadge.vue'
import StatTile from '@/components/StatTile.vue'

const auth = useAuthStore()
const gradesStore = useGradesStore()
const { currentUser } = storeToRefs(auth)

/**
 * Every subject with your own grade. The person comes from the store, NOT
 * from the URL: with /student/grades/:studentId a foreign ID in the address
 * bar could read someone else's grades.
 *
 * `currentUser` can be `null` in theory - the route guard rules that out in
 * practice, but the compiler doesn't know that, so the case is handled.
 */
const rows = computed(() => {
  const user = currentUser.value
  if (user === null) return []
  return gradesStore.gradesForStudent(user.id)
})

const ownGrades = computed(() => rows.value.map((row) => row.grade))
const graded = computed(() => gradedCount(ownGrades.value))
</script>

<template>
  <div class="space-y-6">
    <h2 v-if="currentUser" class="text-2xl font-semibold">Hello {{ currentUser.firstName }}</h2>

    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile
        label="Average"
        :value="formatAverage(average(ownGrades))"
        hint="across all assessed subjects"
      />
      <StatTile label="Assessed subjects" :value="`${graded} / ${rows.length}`" />
      <StatTile label="Open" :value="String(rows.length - graded)" />
    </div>

    <div class="rounded-lg border border-slate-200 bg-white">
      <!-- An empty table looks like a bug. Say what's going on instead. -->
      <EmptyState
        v-if="graded === 0"
        title="No assessments yet"
        description="Once your instructor records something, it shows up here."
      />

      <table v-else class="w-full text-left text-sm">
        <thead class="border-b border-slate-300 text-slate-500">
          <tr>
            <th class="px-4 py-2 font-medium">Subject</th>
            <th class="px-4 py-2 font-medium">Semester</th>
            <th class="px-4 py-2 font-medium">Grade</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="row in rows" :key="row.subject.id">
            <td class="px-4 py-3">
              <div class="font-medium">{{ row.subject.name }}</div>
              <div class="text-xs text-slate-500">
                {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
              </div>
            </td>
            <td class="px-4 py-3 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
            <td class="px-4 py-3"><GradeBadge :grade="row.grade" /></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
```

</details>

<!-- listing:end -->
