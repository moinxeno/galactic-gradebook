# Chapter 13 — The trainee's view

> **Time:** about 1–1.5 h
> **Concepts:** [Derived data and empty states](../concepts/11-derived-data-and-empty-states.md)

## Where you stand

The instructor's side is complete and survives a reload. A trainee who signs in, however, has nowhere
to go, because the second role does not have a view of its own yet.

## What's new

You build a dashboard that shows a trainee **their own** grades in all subjects, and the role finally
decides where you land after signing in.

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

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 13` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 13 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Add `gradesForStudent(studentId)` to the store.** It returns every subject together with this
   person's grade. Give the result a named type:

   In `src/stores/grades.ts`, extend the type import and add the type above the store:

   **✎ `src/stores/grades.ts`** — changed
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

   Then add the function itself, next to `gradeOf`, and add it to the `return` of the store:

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

   A named type is clearer than an anonymous object, since the view uses it in `v-for` and anyone
   reading the store can see at a glance what the function returns.

2. **Create `views/student/DashboardView.vue`** with the route `/student/grades`, the name
   `student-dashboard` and `meta: { role: 'student' }`. Up to now, the function `homeRouteFor` from
   [chapter 09](09-router-guards.md) sent trainees to the page for unknown addresses. It can now return
   a sensible destination for both roles:

   In `src/router/index.ts`, add the route before the catch-all and change `homeRouteFor`:

   **✎ `src/router/index.ts`** — changed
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

3. **Take the person from the store, not from the URL.** This is the most important decision of the
   chapter:

   Create `src/views/student/DashboardView.vue`. The file already contains the key figures and the empty state of steps 4 and 5, so type all of it now and read on afterwards:

   **★ `src/views/student/DashboardView.vue`** — new file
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

   If the route were `/student/grades/:studentId` instead, anyone could type another person's ID into
   the address bar and read their grades. Information that never comes from the URL cannot be manipulated through it.

   **Try it:** sign in as a trainee (the username and the password are the last name in lowercase, for
   example `tano`) and type `/lecturer/subjects` into the address bar. The guard from
   [chapter 09](09-router-guards.md) sends you straight back to your own page.

   In theory, `currentUser` can be `null`. In practice the guard rules that out, but the compiler cannot
   know that, so handle the case properly instead of silencing it with `!`.

4. **Show three key figures** with `StatTile`: the trainee's average, the number of assessed subjects
   (for example `3 / 6`) and the number of subjects still open. For now, calculate them directly with
   `average` and `gradedCount` from `lib/grades.ts`.

5. **Create `components/EmptyState.vue`** for the case that nothing has been assessed yet. It takes a
   `title`, an optional `description` and a default slot for an action. An empty table looks like a
   mistake, while a sentence explaining the situation does not:

   **★ `src/components/EmptyState.vue`** — new file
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

6. **Make `AppNav` aware of the role.** Add one `RouterLink` whose target depends on `isLecturer` from
   the auth store, so that instructors see *Subjects* and trainees see *My assessments*. Use
   `active-class` to style the link while its route is active. The router adds and removes that class
   for you, so you do not need to keep track of it yourself:

   **✎ `src/components/AppNav.vue`** — changed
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

### Polish

The table sits in a white card styled with `rounded-lg border border-slate-200 bg-white`. The header
cells use `px-4 py-2 font-medium`, and the rows in the body are separated by
`divide-y divide-slate-200` on the `<tbody>`, which means one class on the parent instead of a border on
every row. The active navigation link gets `bg-slate-100 font-medium text-slate-900` through
`active-class`.

## What's still simplified

The dashboard is a first version.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| There is no comparison with the cohort. | That is the next chapter. | [Chapter 14](14-cohort-comparison-chart.md) |
| The key figures are calculated by hand. | A composable for this comes right up. | [Chapter 14](14-cohort-comparison-chart.md) |
| Every trainee sees all six subjects. | There is only one academy. | [Chapter 15](15-four-academies.md) |
| A grade has no label such as "good". | Labels arrive together with the statistics. | [Chapter 14](14-cohort-comparison-chart.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] Signing in with `tano` / `tano` takes you to `/student/grades`.
- [ ] Signing in with `yoda` / `yoda` still takes you to `/lecturer/subjects`.
- [ ] The dashboard shows six subjects, two of them with a grade.
- [ ] Opening `/lecturer/subjects` as a trainee sends you back to your own dashboard.
- [ ] A grade that an instructor saves is visible when you sign in as the trainee afterwards.
- [ ] When all grades are cleared, the empty state appears instead of an empty table.

## Commit

Both roles now have their own view, so save this state.

```bash
git add -A && git commit -m "feat: dashboard with your own grades"
```

## Further reading

- [Concepts: Derived data and empty states](../concepts/11-derived-data-and-empty-states.md) explains how the trainee's
  screens are computed from the grade book.
- `reference/src/views/student/DashboardView.vue` shows the finished dashboard.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/13-trainee-dashboard/`](../../steps/13-trainee-dashboard/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 13
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/13-trainee-dashboard
```

**5 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue .............. ✎ changed
    EmptyState.vue ..........     ★ new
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
    index.ts ................ ✎ changed
  stores/
    auth.ts
    grades.ts ............... ✎ changed
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    student/
      DashboardView.vue .....     ★ new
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
package-lock.json  (generated)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details open><summary><code>src/components/AppNav.vue</code> — changed</summary>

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

<details><summary><code>src/components/EmptyState.vue</code> — new</summary>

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

<details open><summary><code>src/router/index.ts</code> — changed</summary>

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

<details open><summary><code>src/stores/grades.ts</code> — changed</summary>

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

<details><summary><code>src/views/student/DashboardView.vue</code> — new</summary>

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
