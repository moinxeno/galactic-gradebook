# Chapter 06 — Two views under their own URLs

> **Time:** about 1–1.5 h
> **Concepts:** [Router](../concepts/07-router.md)

## Where you stand

Subject list and grade form both live in `App.vue`, switched by a `ref`. A reload throws you
back to the list, and there's no such thing as a link to a single subject.

## What's new

vue-router with two routes. `App.vue` becomes the shell, the two views move to `src/views/`.
Still no sign-in.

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

1. **Install and wire it up.** The router is a runtime library — it ships to the browser — so
   this time **without** `-D`:

   ```bash
   npm install vue-router
   ```

   It lands under `dependencies` in `package.json`, not `devDependencies`. Then in `main.ts`:

   ```ts
   import router from './router'

   const app = createApp(App)
   app.use(router)
   app.mount('#app')
   ```

   `App.vue` shrinks to the heading and `<RouterView />` — the spot where the router renders
   whatever view matches the URL.

2. **`src/router/index.ts`** with `createWebHistory`, a redirect from `/` to the list, and the
   two routes. For the second one:

   ```ts
   {
     path: '/lecturer/subjects/:subjectId',
     name: 'lecturer-grade-entry',
     props: true,
     component: () => import('@/views/lecturer/GradeEntryView.vue'),
   }
   ```

   `props: true` passes the route parameter in as a prop. The view then never calls
   `useRoute()` and stays testable in isolation — that pays off in
   [chapter 19](19-tests-vitest.md). `() => import(...)` loads the view only on first visit; in
   [chapter 20](20-build-deployment.md) you'll see in the build output that this really does
   produce separate files.

3. **Create the two views** and move the content out of `App.vue`. The list links with
   `<RouterLink :to="{ name: 'lecturer-grade-entry', params: { subjectId: row.subject.id } }">`
   instead of a button — named routes with params, no strings glued together.

4. **`GradeEntryView`** takes `defineProps<{ subjectId: string }>()` and looks the subject up
   in the seed itself. Both views call `createGradeBook()` for their own read-only copy of the
   grades — and both carry the same `gradesOf` line. That duplication is deliberate: it's the
   itch a store scratches in [chapter 10](10-grades-store-and-draft.md).

5. **Catch an unknown subject.** Visit `/lecturer/subjects/f99`. If the view crashes, that's
   the normal first attempt: an ID from the URL is freely chosen. Show a friendly message with
   a link back to the list instead.

6. **The watcher you'll need soon.** Switch from `f02` to `f03` via the list. If the view had
   local state, it would stay put — Vue reuses the component because the same route matches.
   You won't notice anything yet; in [chapter 10](10-grades-store-and-draft.md) that's exactly
   the bug that lets you enter grades into the wrong subject.

### Polish

Mostly carried over from chapter 05. New: the back link
`text-sm text-slate-500 hover:underline` above the heading, and a card for the "not found"
case — `rounded-lg border border-slate-200 bg-white p-8`. `inline-block` on its link lets the
`mt-4` margin apply; vertical margins do nothing on inline elements.

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Every URL is open to everyone | with no sign-in there's nothing to protect | [Chapter 09](09-router-guards.md) |
| No 404 route | one more route once the rest is in place | [Chapter 09](09-router-guards.md) |
| Only the instructor side | the trainee view needs a sign-in first | [Chapter 13](13-trainee-dashboard.md) |
| The form only displays grades | input needs the draft | [Chapter 10](10-grades-store-and-draft.md) |
| Each view builds its own grade book | read-only, so nobody notices yet | [Chapter 10](10-grades-store-and-draft.md) |

## Review

- [ ] `/lecturer/subjects` shows the list, clicking leads to `/lecturer/subjects/f01`
- [ ] Reloading on `/lecturer/subjects/f01` still shows the same subject
- [ ] The browser's back button works
- [ ] `/` redirects to the list
- [ ] `/lecturer/subjects/f99` shows a message instead of crashing
- [ ] In the network tab, the first click loads its own JS chunk
- [ ] `vue-router` is under `dependencies` in `package.json`, not `devDependencies`

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "feat: router with subject list and assessment form"
```

## Further reading

- [Concepts: Router](../concepts/07-router.md) — routes, params, `props: true`, lazy loading
- [Concepts: Project anatomy and npm](../concepts/16-project-anatomy.md) — `dependencies`
  vs. `devDependencies`

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/06-router-two-views/`](../../../steps/06-router-two-views/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/06-router-two-views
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
    index.ts  ★ new
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue  ★ new
      SubjectListView.vue  ★ new
  App.vue  ✎ changed
  main.ts  ✎ changed
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json  ✎ changed  (generated)
package.json  ✎ changed
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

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

<details><summary><code>src/App.vue</code> — changed</summary>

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

</details>

<details><summary><code>src/main.ts</code> — changed</summary>

```ts
import './assets/main.css'

import { createApp } from 'vue'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(router)

app.mount('#app')
```

</details>

<details><summary><code>package.json</code> — changed</summary>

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
