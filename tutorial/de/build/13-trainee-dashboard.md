# Kapitel 13 — Die Ansicht der Lernenden

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Abgeleitete Daten und leere Zustände](../concepts/11-derived-data-and-empty-states.md)

## Wo du stehst

Die Seite der Lehrenden ist vollständig und überlebt ein Neuladen. Wer sich aber als lernende Person
anmeldet, kann nirgends hin, weil die zweite Rolle noch keine eigene View hat.

## Was dazukommt

Du baust ein Dashboard, das einer lernenden Person **ihre eigenen** Noten in allen Fächern zeigt, und
endlich entscheidet die Rolle, wo du nach der Anmeldung landest.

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

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 13` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 13 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Ergänze `gradesForStudent(studentId)` im Store.** Die Funktion liefert jedes Fach zusammen mit der
   Note dieser Person. Gib dem Ergebnis einen benannten Typ:

   Erweitere in `src/stores/grades.ts` den Typ-Import und ergänze den Typ über dem Store:

   **✎ `src/stores/grades.ts`** — geändert
   <!-- from: tutorial/steps/13-trainee-dashboard/src/stores/grades.ts -->
   ```ts
   import { isGrade } from '@/lib/grades'
   import { useLocalStorage } from '@/composables/useLocalStorage'
   import type { Grade, GradeBook, StudentId, Subject, SubjectId } from '@/types/domain'
   ```

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/13-trainee-dashboard/src/stores/grades.ts -->
   ```ts
   import type { Grade, GradeBook, StudentId, Subject, SubjectId } from '@/types/domain'

   const GRADES_KEY = 'gradebook.grades'

   /** One grade per subject - the view a trainee has of themselves. */
   export interface StudentGradeRow {
     subject: Subject
     grade: Grade | null
   }
   ```

   Ergänze dann die Funktion selbst neben `gradeOf` und nimm sie in das `return` des Stores auf:

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/13-trainee-dashboard/src/stores/grades.ts -->
   ```ts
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
   ```

   **✎ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/13-trainee-dashboard/src/stores/grades.ts -->
   ```ts
       book,
       gradedCountBySubject,
       gradesForSubject,
       gradeMapForSubject,
       gradesForStudent,
       gradeOf,
   ```

   Ein benannter Typ ist klarer als ein anonymes Objekt, denn die View verwendet ihn in `v-for`, und wer
   den Store liest, sieht auf einen Blick, was die Funktion liefert.

2. **Lege `views/student/DashboardView.vue` an** mit der Route `/student/grades`, dem Namen
   `student-dashboard` und `meta: { role: 'student' }`. Bisher hat die Funktion `homeRouteFor` aus
   [Kapitel 09](09-router-guards.md) Lernende auf die Seite für unbekannte Adressen geschickt. Nun kann sie
   für beide Rollen ein sinnvolles Ziel liefern:

   Ergänze in `src/router/index.ts` die Route vor dem Catch-all und ändere `homeRouteFor`:

   **✎ `src/router/index.ts`** — geändert
   <!-- from: tutorial/steps/13-trainee-dashboard/src/router/index.ts -->
   ```ts
         component: () => import('@/views/lecturer/GradeEntryView.vue'),
         meta: { role: 'lecturer' },
       },
       {
         path: '/student/grades',
         name: 'student-dashboard',
         component: () => import('@/views/student/DashboardView.vue'),
         meta: { role: 'student' },
       },
   ```

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/13-trainee-dashboard/src/router/index.ts -->
   ```ts
         component: () => import('@/views/NotFoundView.vue'),
         meta: { public: true },
       },
     ],
   })

   /** Where a role lands after signing in. */
   function homeRouteFor(role: Role) {
     return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }
   }
   ```

3. **Nimm die Person aus dem Store, nicht aus der URL.** Das ist die wichtigste Entscheidung des
   Kapitels:

   Lege `src/views/student/DashboardView.vue` an. Die Datei enthält schon die Kennzahlen und den leeren Zustand aus den Schritten 4 und 5, tippe also alles jetzt ab und lies danach weiter:

   **★ `src/views/student/DashboardView.vue`** — neue Datei
   <!-- from: tutorial/steps/13-trainee-dashboard/src/views/student/DashboardView.vue -->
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

   Hieße die Route stattdessen `/student/grades/:studentId`, könnte jeder die ID einer anderen Person in die
   Adresszeile tippen und deren Noten lesen. Was nie aus der URL kommt, lässt sich auch nicht über sie manipulieren.

   **Probier's aus:** Melde dich als lernende Person an (Benutzername und Passwort sind der kleingeschriebene
   Nachname, zum Beispiel `tano`) und tippe `/lecturer/subjects` in die Adressleiste. Der Guard aus
   [Kapitel 09](09-router-guards.md) schickt dich sofort auf deine eigene Seite zurück.

   Theoretisch kann `currentUser` den Wert `null` haben. Praktisch schließt der Guard das aus, aber das
   kann der Compiler nicht wissen. Behandle den Fall deshalb richtig, statt ihn mit `!` zum Schweigen zu
   bringen.

4. **Zeige drei Kennzahlen** mit `StatTile`: den Durchschnitt der Person, die Anzahl bewerteter Fächer (zum
   Beispiel `3 / 6`) und die Anzahl noch offener Fächer. Berechne sie vorerst direkt mit `average` und
   `gradedCount` aus `lib/grades.ts`.

5. **Lege `components/EmptyState.vue` an** für den Fall, dass noch nichts bewertet ist. Die Komponente
   nimmt einen `title`, eine optionale `description` und einen Default-Slot für eine Aktion. Eine leere
   Tabelle sieht nach einem Fehler aus, ein Satz, der die Lage erklärt, dagegen nicht:

   **★ `src/components/EmptyState.vue`** — neue Datei
   <!-- from: tutorial/steps/13-trainee-dashboard/src/components/EmptyState.vue -->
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

6. **Lass `AppNav` die Rolle berücksichtigen.** Ergänze einen `RouterLink`, dessen Ziel von `isLecturer`
   aus dem Auth-Store abhängt, sodass Lehrende *Subjects* sehen und Lernende *My assessments*. Gestalte den
   Link mit `active-class`, solange seine Route aktiv ist. Der Router setzt und entfernt diese Klasse für
   dich, du musst also nicht selbst Buch führen:

   **✎ `src/components/AppNav.vue`** — geändert
   <!-- from: tutorial/steps/13-trainee-dashboard/src/components/AppNav.vue -->
   ```ts
   import { useAuthStore } from '@/stores/auth'

   const auth = useAuthStore()

   // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
   // the value once, and the navigation would never update.
   const { currentUser, isLecturer } = storeToRefs(auth)
   ```

   **✎ `src/components/AppNav.vue`**
   <!-- from: tutorial/steps/13-trainee-dashboard/src/components/AppNav.vue -->
   ```vue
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
   ```

### Feinschliff

Die Tabelle sitzt in einer weißen Karte mit `rounded-lg border border-slate-200 bg-white`. Die Kopfzellen
verwenden `px-4 py-2 font-medium`, und die Zeilen im Körper werden durch `divide-y divide-slate-200` am
`<tbody>` getrennt. Das ist eine Klasse am Elternelement statt eines Rahmens an jeder Zeile. Der aktive
Navigationslink bekommt über `active-class` die Klassen `bg-slate-100 font-medium text-slate-900`.

## Was noch vereinfacht ist

Das Dashboard ist eine erste Fassung.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Es gibt keinen Vergleich mit dem Jahrgang. | Das ist das nächste Kapitel. | [Kapitel 14](14-cohort-comparison-chart.md) |
| Die Kennzahlen werden von Hand berechnet. | Ein Composable dafür kommt gleich. | [Kapitel 14](14-cohort-comparison-chart.md) |
| Alle Lernenden sehen alle sechs Fächer. | Es gibt nur eine Akademie. | [Kapitel 15](15-four-academies.md) |
| Eine Note hat keine Bezeichnung wie „good". | Bezeichnungen kommen zusammen mit der Statistik. | [Kapitel 14](14-cohort-comparison-chart.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Die Anmeldung mit `tano` / `tano` führt zu `/student/grades`.
- [ ] Die Anmeldung mit `yoda` / `yoda` führt weiterhin zu `/lecturer/subjects`.
- [ ] Das Dashboard zeigt sechs Fächer, zwei davon mit einer Note.
- [ ] Öffnest du als lernende Person `/lecturer/subjects`, wirst du auf dein eigenes Dashboard
      zurückgeschickt.
- [ ] Eine Note, die eine lehrende Person speichert, ist sichtbar, wenn du dich danach als die lernende
      Person anmeldest.
- [ ] Sind alle Noten geleert, erscheint der Leerzustand statt einer leeren Tabelle.

## Commit

Beide Rollen haben nun ihre eigene View. Sichere diesen Stand.

```bash
git add -A && git commit -m "feat: dashboard with your own grades"
```

## Zum Nachlesen

- [Konzepte: Abgeleitete Daten und leere Zustände](../concepts/11-derived-data-and-empty-states.md) erklärt, wie die Ansichten der
  Lernenden aus dem Notenbuch berechnet werden.
- `reference/src/views/student/DashboardView.vue` zeigt das fertige Dashboard.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/13-trainee-dashboard/`](../../steps/13-trainee-dashboard/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 13
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/13-trainee-dashboard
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
    AppNav.vue .............. ✎ geändert
    EmptyState.vue ..........      ★ neu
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
    index.ts ................ ✎ geändert
  stores/
    auth.ts
    grades.ts ............... ✎ geändert
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    student/
      DashboardView.vue .....      ★ neu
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

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details open><summary><code>src/components/AppNav.vue</code> — geändert</summary>

```diff
 <script setup lang="ts">
 import { storeToRefs } from 'pinia'
 import { RouterLink } from 'vue-router'
 import { signOut } from '@/router'
 import { useAuthStore } from '@/stores/auth'
 
 const auth = useAuthStore()
 
 // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
 // the value once, and the navigation would never update.
-const { currentUser } = storeToRefs(auth)
+const { currentUser, isLecturer } = storeToRefs(auth)
 </script>
 
 <template>
   <header class="border-b border-slate-200 bg-white">
     <div class="mx-auto flex max-w-3xl items-center gap-6 px-8 py-3">
       <RouterLink :to="{ name: 'home' }" class="font-semibold text-slate-800">
         Galactic Gradebook
       </RouterLink>
+
+      <!-- One link per role. `active-class` applies while the route matches. -->
+      <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
+        <RouterLink
+          :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
+          class="rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100"
+          active-class="bg-slate-100 font-medium text-slate-900"
+        >
+          {{ isLecturer ? 'Subjects' : 'My assessments' }}
+        </RouterLink>
+      </nav>
 
       <div v-if="currentUser" class="ml-auto flex items-center gap-3">
         <span class="text-sm text-slate-500">Hello {{ currentUser.firstName }}</span>
         <button
           type="button"
           class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
           @click="signOut"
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

<details open><summary><code>src/router/index.ts</code> — geändert</summary>

```diff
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
+      path: '/student/grades',
+      name: 'student-dashboard',
+      component: () => import('@/views/student/DashboardView.vue'),
+      meta: { role: 'student' },
+    },
+    {
       path: '/:pathMatch(.*)*',
       name: 'not-found',
       component: () => import('@/views/NotFoundView.vue'),
       meta: { public: true },
     },
   ],
 })
 
 /** Where a role lands after signing in. */
 function homeRouteFor(role: Role) {
-  // There are no trainee views yet - chapter 13 adds them.
-  return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'not-found' }
+  return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }
 }
 
 /** True while `signOut()` is navigating; the guard below reads it. */
 let signingOut = false
 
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
 
   // Signing out. A view's own leave guard has run before this one, with the
   // user still signed in, and has agreed. Only now does the session end.
   if (signingOut && to.name === 'login') {
     auth.logout()
     return true
   }
 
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
 
 /**
  * Leaves the page first and signs out second. The other way round, a view with
  * unsaved work would be asked about it when its user is already gone.
  */
 async function signOut() {
   signingOut = true
   try {
     await router.push({ name: 'login' })
   } finally {
     signingOut = false
   }
 }
 
 export default router
 export { homeRouteFor, signOut }
```

</details>

<details open><summary><code>src/stores/grades.ts</code> — geändert</summary>

```diff
 import { computed } from 'vue'
 import { defineStore } from 'pinia'
 import { createGradeBook, students, subjects } from '@/data/seed'
 import { isGrade } from '@/lib/grades'
 import { useLocalStorage } from '@/composables/useLocalStorage'
-import type { Grade, GradeBook, StudentId, SubjectId } from '@/types/domain'
+import type { Grade, GradeBook, StudentId, Subject, SubjectId } from '@/types/domain'
 
 const GRADES_KEY = 'gradebook.grades'
 
+/** One grade per subject - the view a trainee has of themselves. */
+export interface StudentGradeRow {
+  subject: Subject
+  grade: Grade | null
+}
+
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
 
+  /** Every subject with this trainee's grade. */
+  function gradesForStudent(studentId: StudentId): StudentGradeRow[] {
+    return subjects.map((subject) => ({
+      subject,
+      grade: book.value[subject.id]?.[studentId] ?? null,
+    }))
+  }
+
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
+    gradesForStudent,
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
