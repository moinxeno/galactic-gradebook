# Chapter 05 — The subject list

> **Time:** about 1–1.5 h
> **Concepts:** [Domain model](../concepts/06-domain-model.md)

## Where you stand

Six subjects and ten trainees sit in the seed, `lib/grades.ts` does the math. But only the one
subject hardcoded in the source ever shows up.

## What's new

A table of **every** subject with progress and average, and a click switches the subject on
screen. Still no router — the selection is a `ref`.

```mermaid
flowchart TD
  App["App.vue<br/>+ rows computed<br/>+ selectedId ref"] --> Seed["data/seed.ts"]
  App --> Lib["lib/grades.ts"]
  App --> Badge["GradeBadge.vue"]
  App --> Tile["StatTile.vue"]
  classDef new stroke-width:3px
  class App new
```

## The path

1. **The enriched row.** A table row is more than a subject — it carries progress and average
   along with it. That enrichment belongs in a `computed`, not in the template, where it would
   re-run on every render:

   ```ts
   const rows = computed(() =>
     subjects.map((subject) => {
       const grades = students.map((student) => book.value[subject.id]?.[student.id] ?? null)
       const graded = gradedCount(grades)

       return {
         subject,
         graded,
         isComplete: graded === students.length,
         average: average(grades),
       }
     }),
   )
   ```

   `gradesOf(subjectId)` is a small helper next to it — the one line from chapter 04 that pulls
   a subject's grades in roster order, now as a function, because the list needs it for every
   subject.

2. **The table** with subject, semester, `graded / total`, average, and an "Assess" button.
   `:key="row.subject.id"`. A real `<table>` with `<thead>` and `<tbody>` — it *is* tabular
   data, and screen readers announce rows and columns.

3. **The selection** as `const selectedId = ref<SubjectId | null>(null)`. When it's `null`, the
   page shows the list; otherwise the grade rows for the chosen subject plus a back button.

4. **The metrics up top:** subject count, subjects still open, overall average across every
   subject. For the last one, `flatMap` is the right tool — one list of all grades across all
   subjects, then `average` on top of that.

5. **Sort by two criteria.** Subjects should be ordered by semester, and within a semester by
   number. That's a job for `seed.ts`, not the view. Instead of a two-step comparator, a single
   sort key is enough:

   ```ts
   export const subjects = [...SUBJECTS].sort((a, b) => sortKey(a) - sortKey(b))

   function sortKey(subject: { semester: number; id: string }): number {
     return subject.semester * 1000 + Number(subject.id.slice(1))
   }
   ```

   The first criterion dominates because its contribution is always larger than anything the
   second one can add. (`function` declarations are hoisted, so using `sortKey` above its
   definition works.)

### Polish

A table that's readable without a design system:

- `w-full text-left text-sm` on the `<table>`; the header row in `text-slate-500` with a bottom
  border, the body with `divide-y divide-slate-200`
- `hover:bg-slate-100` on each row — a quiet hint which row the button belongs to
- progress colored by state, with a ternary in `:class`:
  `:class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"`. `class` and `:class`
  live side by side on one element; Vue merges them.
- `text-sky-700 hover:underline` on the buttons: they look like links because they act like
  navigation

Don't start on colors and tokens beyond that — that only pays off once you know which
components actually exist ([chapter 17](17-tailwind-layout.md)).

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Switching subjects via a `ref` instead of the URL | you'll see for yourself why that isn't enough | [Chapter 06](06-router-two-views.md) |
| List and form in one file | two views need a router first | [Chapter 06](06-router-two-views.md) |
| `book` is a local `ref` in `App.vue` | a store comes later | [Chapter 10](10-grades-store-and-draft.md) |
| Everyone sees every subject | there's no sign-in yet | [Chapter 08](08-auth-store.md), [Chapter 15](15-four-academies.md) |
| Table as a bare `<table>` | `BaseTable` only pays off with several tables | [Chapter 16](16-base-components.md) |

## Review

- [ ] Six subjects sit in the table, sorted by semester
- [ ] Two subjects show `10 / 10`, four show `0 / 10`
- [ ] The overall average looks right and becomes `–` if you empty `PREFILLED`
- [ ] Clicking "Assess" shows the ten trainees for that subject
- [ ] **The sore spot:** hitting reload on the detail view drops you back on the list, and you
      can't send anyone a link to a subject. Remember that — it's the reason for
      [chapter 06](06-router-two-views.md).

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "feat: subject list with progress and average"
```

## Further reading

- [Concepts: Domain model](../concepts/06-domain-model.md) — fixtures, sort keys, working with assessments
- `reference/src/views/lecturer/SubjectListView.vue` — the same `rows` idea, just with a store
  and an academy

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/05-subject-list/`](../../../steps/05-subject-list/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/05-subject-list
```

**2 new or changed, 0 deleted** (★ new, ✎ changed):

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
    seed.ts  ✎ changed
    students.ts
    subjects.ts
  lib/
    grades.ts
  types/
    domain.ts
  App.vue  ✎ changed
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

<details><summary><code>src/data/seed.ts</code> — changed</summary>

```ts
import type { Grade, GradeBook } from '@/types/domain'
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

<details><summary><code>src/App.vue</code> — changed</summary>

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { createGradeBook, students, subjects } from '@/data/seed'
import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
import { GRADES, type SubjectId } from '@/types/domain'
import GradeBadge from '@/components/GradeBadge.vue'
import StatTile from '@/components/StatTile.vue'

const book = ref(createGradeBook())

/** All grades of one subject, in roster order. */
function gradesOf(subjectId: SubjectId) {
  return students.map((student) => book.value[subjectId]?.[student.id] ?? null)
}

/**
 * A row is more than a subject: it carries progress and average along with
 * it. That enrichment belongs in a `computed`, not in the template - there it
 * would run again on every render.
 */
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

// flatMap: one list of every grade across every subject, then one average.
const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))

// The selection lives in a ref. A reload forgets it - chapter 06 fixes that.
const selectedId = ref<SubjectId | null>(null)

const selected = computed(() => subjects.find((subject) => subject.id === selectedId.value))
const selectedGrades = computed(() => (selectedId.value === null ? [] : gradesOf(selectedId.value)))
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>

    <!-- The list -->
    <template v-if="selected === undefined">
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
              <button
                type="button"
                class="font-medium text-sky-700 hover:underline"
                @click="selectedId = row.subject.id"
              >
                {{ row.isComplete ? 'Edit' : 'Assess' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </template>

    <!-- One subject -->
    <template v-else>
      <div>
        <button
          type="button"
          class="text-sm text-slate-500 hover:underline"
          @click="selectedId = null"
        >
          ← All subjects
        </button>
        <h2 class="mt-1 text-2xl font-semibold">{{ selected.name }}</h2>
        <p class="text-sm text-slate-500">
          {{ selected.shortName }} · semester {{ selected.semester }} · {{ selected.ects }} ECTS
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
          <GradeBadge :grade="selectedGrades[index] ?? null" />
        </li>
      </ul>

      <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
        <span v-for="grade in GRADES" :key="grade">
          {{ grade }}: {{ distribution(selectedGrades)[grade] }}×
        </span>
      </p>
    </template>
  </main>
</template>
```

</details>

<!-- listing:end -->
