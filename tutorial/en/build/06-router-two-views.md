# Chapter 06 — Two views under their own URLs

> **Time:** about 1–1.5 h
> **Concepts:** [Router](../concepts/07-router.md)

## Where you stand

The subject list and the grade form both live in `App.vue`, and a `ref` decides which of the two
you see. This works, but the browser knows nothing about it. If you reload the page, you are thrown
back to the list, the back button does not help, and there is no way to send someone a link to a
single subject.

## What's new

You solve these problems with a router, which connects URLs to views. In this chapter you add
vue-router with two routes, move the two screens into their own files under `src/views/`, and turn
`App.vue` into a shell that surrounds them. There is still no sign-in.

```mermaid
flowchart TD
  main["main.ts<br/>+ app.use(router)"] --> App["App.vue<br/>RouterView"]
  App --> Router["+ router/index.ts"]
  Router --> List["+ views/lecturer/SubjectListView.vue"]
  Router --> Entry["+ views/lecturer/GradeEntryView.vue"]
  List --> Seed["data/seed.ts"]
  Entry --> Seed
  classDef new stroke-width:3px
  class Router,List,Entry new
```

**This chapter's route map:**

```mermaid
flowchart LR
  Root["/"] -->|redirect| List["/lecturer/subjects<br/>SubjectListView"]
  List -->|RouterLink| Entry["/lecturer/subjects/:subjectId<br/>GradeEntryView"]
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 06` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 06 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Install and wire it up.** Unlike the tools you installed so far, the router is part of the
   application itself: its code is sent to the browser and runs there. For that reason you install
   it **without** `-D`:

   ```bash
   npm install vue-router
   ```

   You will find it under `dependencies` in `package.json`, not under `devDependencies`. Installing
   the package is not enough, though, because your app also has to know about the router. Register
   it in `main.ts` before the app is mounted:

   **✎ `src/main.ts`** — changed
   <!-- from: tutorial/steps/06-router-two-views/src/main.ts -->
   ```ts
   import './assets/main.css'

   import { createApp } from 'vue'

   import App from './App.vue'
   import router from './router'

   const app = createApp(App)

   app.use(router)

   app.mount('#app')
   ```

   `app.use` makes the router available to every component. `App.vue` can now shrink to the heading and a single `<RouterView />`:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/06-router-two-views/src/App.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterView } from 'vue-router'
   </script>

   <template>
     <main class="mx-auto max-w-3xl space-y-6 p-8">
       <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
       <!-- The router renders the view that matches the URL here. -->
       <RouterView />
     </main>
   </template>
   ```

   This element is a placeholder: the router renders whichever view
   matches the current URL in that spot, while everything around it stays on screen.

2. **Define the routes.** Create `src/router/index.ts`. This file is the one place that says which
   URL shows which view. It uses `createWebHistory`, which gives you normal-looking paths such as
   `/lecturer/subjects` instead of paths with a `#` in them. It also contains a redirect from `/`
   to the subject list, so that visitors of the start page do not end up on an empty screen, and the two routes:

   **★ `src/router/index.ts`** — new file
   <!-- from: tutorial/steps/06-router-two-views/src/router/index.ts -->
   ```ts
   import { createRouter, createWebHistory } from 'vue-router'

   const router = createRouter({
     // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
     history: createWebHistory(import.meta.env.BASE_URL),
     routes: [
       {
         path: '/',
         redirect: { name: 'lecturer-subjects' },
       },
       {
         path: '/lecturer/subjects',
         name: 'lecturer-subjects',
         // `() => import(...)` loads the view on its first visit only - the build
         // turns it into a separate file (chapter 20 shows it).
         component: () => import('@/views/lecturer/SubjectListView.vue'),
       },
       {
         path: '/lecturer/subjects/:subjectId',
         name: 'lecturer-grade-entry',
         // `props: true` passes the route params in as props. The view never
         // calls useRoute() itself and stays testable in isolation.
         props: true,
         component: () => import('@/views/lecturer/GradeEntryView.vue'),
       },
     ],
   })

   export default router
   ```

   The second route deserves a closer look. The colon in `:subjectId` marks a parameter, a part of the path that changes from subject to
   subject. With `props: true`, the router hands that value to the view as an ordinary prop. The
   view therefore does not need to ask the router where it is, which keeps it independent and easy
   to test, because a test can simply pass in a prop.

   The last line, `() => import(...)`, is called *lazy loading*. The view's code is fetched only
   when someone visits the route for the first time, so the first page load stays small. In
   [chapter 20](20-build-deployment.md) you will see in the build output that each lazy view really
   does become a separate file.

3. **Create the two views.** Move the content out of `App.vue` into `SubjectListView.vue` and
   `GradeEntryView.vue` in `src/views/lecturer/`. In the list, replace the button with a link: `<RouterLink :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }">`. Create `src/views/lecturer/SubjectListView.vue` first:

   **★ `src/views/lecturer/SubjectListView.vue`** — new file
   <!-- from: tutorial/steps/06-router-two-views/src/views/lecturer/SubjectListView.vue -->
   ```vue
   <script setup lang="ts">
   import { computed } from 'vue'
   import { RouterLink } from 'vue-router'
   import { createGradeBook, students, subjects } from '@/data/seed'
   import { average, formatAverage, gradedCount } from '@/lib/grades'
   import type { SubjectId } from '@/types/domain'
   import StatTile from '@/components/StatTile.vue'

   // Read-only for now - both views build their own copy. Chapter 10 moves the
   // grade book into a store that both share.
   const book = createGradeBook()

   function gradesOf(subjectId: SubjectId) {
     return students.map((student) => book[subjectId]?.[student.id] ?? null)
   }

   const rows = computed(() =>
     subjects.map((subject) => {
       const grades = gradesOf(subject.id)
       const graded = gradedCount(grades)

       return {
         subject,
         graded,
         isComplete: graded === students.length,
         average: average(grades),
       }
     }),
   )

   const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
   const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
   </script>

   <template>
     <div class="space-y-6">
       <div class="grid gap-4 sm:grid-cols-3">
         <StatTile label="Subjects" :value="String(subjects.length)" />
         <StatTile
           label="Open"
           :value="String(openCount)"
           :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
         />
         <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
       </div>

       <table class="w-full text-left text-sm">
         <thead class="border-b border-slate-300 text-slate-500">
           <tr>
             <th class="py-2 pr-4 font-medium">Subject</th>
             <th class="py-2 pr-4 font-medium">Semester</th>
             <th class="py-2 pr-4 font-medium">Progress</th>
             <th class="py-2 pr-4 text-right font-medium">Ø</th>
             <th class="py-2"></th>
           </tr>
         </thead>
         <tbody class="divide-y divide-slate-200">
           <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-100">
             <td class="py-3 pr-4">
               <div class="font-medium">{{ row.subject.name }}</div>
               <div class="text-xs text-slate-500">
                 {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
               </div>
             </td>
             <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
             <td
               class="py-3 pr-4 tabular-nums"
               :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
             >
               {{ row.graded }} / {{ students.length }}
             </td>
             <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
             <td class="py-3 text-right">
               <!-- A named route with params - no URL strings glued together by hand. -->
               <RouterLink
                 :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }"
                 class="font-medium text-sky-700 hover:underline"
               >
                 {{ row.isComplete ? 'Edit' : 'Assess' }}
               </RouterLink>
             </td>
           </tr>
         </tbody>
       </table>
     </div>
   </template>
   ```

   A `RouterLink` renders a real link, so users can open it in a new tab or copy its address, and
   the router changes the view without reloading the page. Notice that we refer to the route by its
   name and pass the parameter separately. If the path ever changes, you only have to update the
   router file, because no component has glued the URL together from strings.

   **Try it:** open a subject and reload the page. In chapter 05 you landed back on the list. Now you
   stay on the subject, and you can copy the address into a new tab.

4. **Let `GradeEntryView` find its subject.** The view declares
   `defineProps<{ subjectId: string }>()` and uses the ID to look the subject up in the seed data. Create `src/views/lecturer/GradeEntryView.vue` and start with the script:

   **★ `src/views/lecturer/GradeEntryView.vue`** — new file
   <!-- from: tutorial/steps/06-router-two-views/src/views/lecturer/GradeEntryView.vue -->
   ```vue
   <script setup lang="ts">
   import { computed } from 'vue'
   import { RouterLink } from 'vue-router'
   import { createGradeBook, students, subjects } from '@/data/seed'
   import { distribution } from '@/lib/grades'
   import { GRADES } from '@/types/domain'
   import GradeBadge from '@/components/GradeBadge.vue'

   // Comes from the route (`props: true` in the router).
   const props = defineProps<{ subjectId: string }>()

   const book = createGradeBook()

   /**
    * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
    * must not crash the view. `undefined` means: no such subject.
    */
   const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))

   const grades = computed(() =>
     students.map((student) => book[props.subjectId]?.[student.id] ?? null),
   )
   </script>
   ```

   Both views now call `createGradeBook()`, so each of them has its own copy of the grades, and
   both contain a very similar line that collects the grades of one subject. This duplication is
   deliberate. It causes no trouble while the grades are only displayed, and it becomes a real
   problem as soon as one view changes them. That is the moment to introduce a shared store, in
   [chapter 10](10-grades-store-and-draft.md).

5. **Catch an unknown subject.** Now that the ID comes from the URL, anyone can type anything
   there. Try `/lecturer/subjects/f99`. If your view crashes, that is a very common result of a
   first attempt: the lookup found nothing, and the template still tried to read the name of the
   missing subject. Check for this case and show a friendly message with a link back to the list instead. The template below the script starts with that case, and otherwise shows the subject like the list did:

   **★ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/06-router-two-views/src/views/lecturer/GradeEntryView.vue -->
   ```vue
   <template>
     <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white p-8">
       <p class="font-medium">Subject not found</p>
       <p class="mt-1 text-sm text-slate-500">There is nothing here with the ID «{{ subjectId }}».</p>
       <RouterLink
         :to="{ name: 'lecturer-subjects' }"
         class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
       >
         Back to the overview
       </RouterLink>
     </div>

     <div v-else class="space-y-6">
       <div>
         <RouterLink
           :to="{ name: 'lecturer-subjects' }"
           class="text-sm text-slate-500 hover:underline"
         >
           ← All subjects
         </RouterLink>
         <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
         <p class="text-sm text-slate-500">
           {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
         </p>
       </div>

       <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
         <li
           v-for="(student, index) in students"
           :key="student.id"
           class="flex items-center justify-between px-4 py-2"
         >
           <span>
             {{ student.lastName }}, {{ student.firstName }}
             <span class="ml-2 text-xs text-slate-400 tabular-nums">
               {{ student.matriculationNumber }}
             </span>
           </span>
           <GradeBadge :grade="grades[index] ?? null" />
         </li>
       </ul>

       <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
         <span v-for="grade in GRADES" :key="grade">
           {{ grade }}: {{ distribution(grades)[grade] }}×
         </span>
       </p>
     </div>
   </template>
   ```

6. **Remember how Vue reuses views.** There is one behaviour of the router that causes no problem
   today but will matter soon. When you navigate *directly* from one subject URL to another, for
   example from `f02` to `f03`, the same route matches both times. Vue then keeps the existing
   `GradeEntryView` and only changes its `subjectId` prop, instead of creating a new one.

   Anything computed from the prop follows automatically. Local state that was copied once, when
   the view was created, would keep showing the old subject. You will not notice this yet, since
   the view has no local state and every link in your app leads through the list, which creates a
   fresh view. In [chapter 10](10-grades-store-and-draft.md) the form gets local state, and there
   you will protect it with a watcher.

### Polish

Most of the styling is carried over from [chapter 05](05-subject-list.md). Two things are new. The
back link above the heading uses `text-sm text-slate-500 hover:underline`, so that it is easy to
find without competing with the heading. The "not found" message sits in a card styled with
`rounded-lg border border-slate-200 bg-white p-8`. Its link also needs `inline-block`, because a
link is an inline element by default, and vertical margins such as `mt-4` have no effect on inline
elements.

## What's still simplified

The router now knows your two screens, but several things are still missing. Each of them follows
in a later chapter.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Every URL is open to everyone. | Without a sign-in there is nothing to protect yet. | [Chapter 09](09-router-guards.md) |
| There is no 404 route for unknown paths. | It is a single extra route that we add once the rest is in place. | [Chapter 09](09-router-guards.md) |
| Only the instructor's side exists. | The trainee view needs a sign-in first. | [Chapter 13](13-trainee-dashboard.md) |
| The form only displays grades. | Editing them requires a draft, which we have not built yet. | [Chapter 10](10-grades-store-and-draft.md) |
| Each view builds its own grade book. | Nothing changes the grades, so the copies cannot disagree. | [Chapter 10](10-grades-store-and-draft.md) |

## Review

Before you move on, check that your app behaves as follows.

- [ ] `/lecturer/subjects` shows the list, and clicking a subject's link takes you to its own URL,
      for example `/lecturer/subjects/f01`.
- [ ] Reloading the page on `/lecturer/subjects/f01` shows the same subject again.
- [ ] The browser's back button returns you to the list.
- [ ] Visiting `/` redirects you to the list.
- [ ] Visiting `/lecturer/subjects/f99` shows a message instead of crashing.
- [ ] After a reload on the list, the network tab shows that `GradeEntryView.vue` is requested only
      when you first open a subject.
- [ ] `vue-router` is listed under `dependencies` in `package.json`, not under `devDependencies`.
- [ ] After installing a package you look at the diff of `package.json` and know what each new line
      means.

## Commit

Your app now has real URLs and still works, so save this state before you continue.

```bash
git add -A && git commit -m "feat: router with subject list and assessment form"
```

## Further reading

- [Concepts: Router](../concepts/07-router.md) covers routes, parameters, `props: true` and lazy
  loading in more depth.
- [Concepts: Project anatomy and npm](../concepts/16-project-anatomy.md) explains the difference
  between `dependencies` and `devDependencies`.
- [How-to: Add a package](../how-to/add-a-package.md), including what to do on `ERESOLVE`.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/06-router-two-views/`](../../steps/06-router-two-views/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 06
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/06-router-two-views
```

**7 new or changed, 0 deleted** (★ new, ✎ changed):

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
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts
  router/
    index.ts ................     ★ new
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue ....     ★ new
      SubjectListView.vue ...     ★ new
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

<details><summary><code>src/router/index.ts</code> — new</summary>

```ts
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: { name: 'lecturer-subjects' },
    },
    {
      path: '/lecturer/subjects',
      name: 'lecturer-subjects',
      // `() => import(...)` loads the view on its first visit only - the build
      // turns it into a separate file (chapter 20 shows it).
      component: () => import('@/views/lecturer/SubjectListView.vue'),
    },
    {
      path: '/lecturer/subjects/:subjectId',
      name: 'lecturer-grade-entry',
      // `props: true` passes the route params in as props. The view never
      // calls useRoute() itself and stays testable in isolation.
      props: true,
      component: () => import('@/views/lecturer/GradeEntryView.vue'),
    },
  ],
})

export default router
```

</details>

<details><summary><code>src/views/lecturer/GradeEntryView.vue</code> — new</summary>

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { createGradeBook, students, subjects } from '@/data/seed'
import { distribution } from '@/lib/grades'
import { GRADES } from '@/types/domain'
import GradeBadge from '@/components/GradeBadge.vue'

// Comes from the route (`props: true` in the router).
const props = defineProps<{ subjectId: string }>()

const book = createGradeBook()

/**
 * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
 * must not crash the view. `undefined` means: no such subject.
 */
const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))

const grades = computed(() =>
  students.map((student) => book[props.subjectId]?.[student.id] ?? null),
)
</script>

<template>
  <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white p-8">
    <p class="font-medium">Subject not found</p>
    <p class="mt-1 text-sm text-slate-500">There is nothing here with the ID «{{ subjectId }}».</p>
    <RouterLink
      :to="{ name: 'lecturer-subjects' }"
      class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
    >
      Back to the overview
    </RouterLink>
  </div>

  <div v-else class="space-y-6">
    <div>
      <RouterLink
        :to="{ name: 'lecturer-subjects' }"
        class="text-sm text-slate-500 hover:underline"
      >
        ← All subjects
      </RouterLink>
      <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
      <p class="text-sm text-slate-500">
        {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
      </p>
    </div>

    <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      <li
        v-for="(student, index) in students"
        :key="student.id"
        class="flex items-center justify-between px-4 py-2"
      >
        <span>
          {{ student.lastName }}, {{ student.firstName }}
          <span class="ml-2 text-xs text-slate-400 tabular-nums">
            {{ student.matriculationNumber }}
          </span>
        </span>
        <GradeBadge :grade="grades[index] ?? null" />
      </li>
    </ul>

    <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
      <span v-for="grade in GRADES" :key="grade">
        {{ grade }}: {{ distribution(grades)[grade] }}×
      </span>
    </p>
  </div>
</template>
```

</details>

<details><summary><code>src/views/lecturer/SubjectListView.vue</code> — new</summary>

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { createGradeBook, students, subjects } from '@/data/seed'
import { average, formatAverage, gradedCount } from '@/lib/grades'
import type { SubjectId } from '@/types/domain'
import StatTile from '@/components/StatTile.vue'

// Read-only for now - both views build their own copy. Chapter 10 moves the
// grade book into a store that both share.
const book = createGradeBook()

function gradesOf(subjectId: SubjectId) {
  return students.map((student) => book[subjectId]?.[student.id] ?? null)
}

const rows = computed(() =>
  subjects.map((subject) => {
    const grades = gradesOf(subject.id)
    const graded = gradedCount(grades)

    return {
      subject,
      graded,
      isComplete: graded === students.length,
      average: average(grades),
    }
  }),
)

const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
</script>

<template>
  <div class="space-y-6">
    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile label="Subjects" :value="String(subjects.length)" />
      <StatTile
        label="Open"
        :value="String(openCount)"
        :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
      />
      <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
    </div>

    <table class="w-full text-left text-sm">
      <thead class="border-b border-slate-300 text-slate-500">
        <tr>
          <th class="py-2 pr-4 font-medium">Subject</th>
          <th class="py-2 pr-4 font-medium">Semester</th>
          <th class="py-2 pr-4 font-medium">Progress</th>
          <th class="py-2 pr-4 text-right font-medium">Ø</th>
          <th class="py-2"></th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-200">
        <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-100">
          <td class="py-3 pr-4">
            <div class="font-medium">{{ row.subject.name }}</div>
            <div class="text-xs text-slate-500">
              {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
            </div>
          </td>
          <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
          <td
            class="py-3 pr-4 tabular-nums"
            :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
          >
            {{ row.graded }} / {{ students.length }}
          </td>
          <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
          <td class="py-3 text-right">
            <!-- A named route with params - no URL strings glued together by hand. -->
            <RouterLink
              :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }"
              class="font-medium text-sky-700 hover:underline"
            >
              {{ row.isComplete ? 'Edit' : 'Assess' }}
            </RouterLink>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
```

</details>

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-import { computed, ref } from 'vue'
-import { createGradeBook, students, subjects } from '@/data/seed'
-import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
-import { GRADES, type SubjectId } from '@/types/domain'
-import GradeBadge from '@/components/GradeBadge.vue'
-import StatTile from '@/components/StatTile.vue'
-
-const book = ref(createGradeBook())
-
-/** All grades of one subject, in roster order. */
-function gradesOf(subjectId: SubjectId) {
-  return students.map((student) => book.value[subjectId]?.[student.id] ?? null)
-}
-
-/**
- * A row is more than a subject: it carries progress and average along with
- * it. That enrichment belongs in a `computed`, not in the template - there it
- * would run again on every render.
- */
-const rows = computed(() =>
-  subjects.map((subject) => {
-    const grades = gradesOf(subject.id)
-    const graded = gradedCount(grades)
-
-    return {
-      subject,
-      graded,
-      isComplete: graded === students.length,
-      average: average(grades),
-    }
-  }),
-)
-
-const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
-
-// flatMap: one list of every grade across every subject, then one average.
-const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
-
-// The selection lives in a ref. A reload forgets it - chapter 06 fixes that.
-const selectedId = ref<SubjectId | null>(null)
-
-const selected = computed(() => subjects.find((subject) => subject.id === selectedId.value))
-const selectedGrades = computed(() => (selectedId.value === null ? [] : gradesOf(selectedId.value)))
+import { RouterView } from 'vue-router'
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
     <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
-
-    <!-- The list -->
-    <template v-if="selected === undefined">
-      <div class="grid gap-4 sm:grid-cols-3">
-        <StatTile label="Subjects" :value="String(subjects.length)" />
-        <StatTile
-          label="Open"
-          :value="String(openCount)"
-          :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
-        />
-        <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
-      </div>
-
-      <table class="w-full text-left text-sm">
-        <thead class="border-b border-slate-300 text-slate-500">
-          <tr>
-            <th class="py-2 pr-4 font-medium">Subject</th>
-            <th class="py-2 pr-4 font-medium">Semester</th>
-            <th class="py-2 pr-4 font-medium">Progress</th>
-            <th class="py-2 pr-4 text-right font-medium">Ø</th>
-            <th class="py-2"></th>
-          </tr>
-        </thead>
-        <tbody class="divide-y divide-slate-200">
-          <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-100">
-            <td class="py-3 pr-4">
-              <div class="font-medium">{{ row.subject.name }}</div>
-              <div class="text-xs text-slate-500">
-                {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
-              </div>
-            </td>
-            <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
-            <td
-              class="py-3 pr-4 tabular-nums"
-              :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
-            >
-              {{ row.graded }} / {{ students.length }}
-            </td>
-            <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
-            <td class="py-3 text-right">
-              <button
-                type="button"
-                class="font-medium text-sky-700 hover:underline"
-                @click="selectedId = row.subject.id"
-              >
-                {{ row.isComplete ? 'Edit' : 'Assess' }}
-              </button>
-            </td>
-          </tr>
-        </tbody>
-      </table>
-    </template>
-
-    <!-- One subject -->
-    <template v-else>
-      <div>
-        <button
-          type="button"
-          class="text-sm text-slate-500 hover:underline"
-          @click="selectedId = null"
-        >
-          ← All subjects
-        </button>
-        <h2 class="mt-1 text-2xl font-semibold">{{ selected.name }}</h2>
-        <p class="text-sm text-slate-500">
-          {{ selected.shortName }} · semester {{ selected.semester }} · {{ selected.ects }} ECTS
-        </p>
-      </div>
-
-      <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
-        <li
-          v-for="(student, index) in students"
-          :key="student.id"
-          class="flex items-center justify-between px-4 py-2"
-        >
-          <span>
-            {{ student.lastName }}, {{ student.firstName }}
-            <span class="ml-2 text-xs text-slate-400 tabular-nums">
-              {{ student.matriculationNumber }}
-            </span>
-          </span>
-          <GradeBadge :grade="selectedGrades[index] ?? null" />
-        </li>
-      </ul>
-
-      <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
-        <span v-for="grade in GRADES" :key="grade">
-          {{ grade }}: {{ distribution(selectedGrades)[grade] }}×
-        </span>
-      </p>
-    </template>
+    <!-- The router renders the view that matches the URL here. -->
+    <RouterView />
   </main>
 </template>
```

</details>

<details open><summary><code>src/main.ts</code> — changed</summary>

```diff
 import './assets/main.css'
 
 import { createApp } from 'vue'
 
 import App from './App.vue'
+import router from './router'
 
-createApp(App).mount('#app')
+const app = createApp(App)
+
+app.use(router)
+
+app.mount('#app')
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
-    "vue": "^3.5.46"
+    "vue": "^3.5.46",
+    "vue-router": "^5.6.1"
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
