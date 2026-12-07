# Chapter 10 — Recording and saving assessments

> **Time:** about 1.5–2 h
> **Concepts:** [Pinia](../concepts/08-pinia.md),
> [The instructor view](../concepts/10-instructor-view.md)

## Where you stand

Signed in, protected routes, subject list and form. Each view builds its own read-only grade
book with `createGradeBook()` — the list has no idea what's happening in the form, and the
form can't change anything yet.

## What's new

A `grades` store as the shared source of truth, and a **draft** in the form: a local copy that
only moves into the store on save.

```mermaid
flowchart TD
  List["SubjectListView.vue"] --> Grades["+ stores/grades.ts"]
  Entry["GradeEntryView.vue<br/>+ draft ref<br/>+ isDirty computed"] --> Grades
  Grades --> Seed["data/seed.ts"]
  Grades --> Lib["lib/grades.ts"]
  classDef new stroke-width:3px
  class Grades,Entry new
```

**Who owns which state:**

```mermaid
flowchart LR
  subgraph Store["stores/grades.ts — shared, durable"]
    Book["book: GradeBook"]
  end
  subgraph View["GradeEntryView — local, fleeting"]
    Draft["draft: Record&lt;StudentId, Grade | null&gt;"]
  end
  Book -->|loadDraft| Draft
  Draft -->|saveSubject| Book
  Draft -.->|compare| Dirty["isDirty"]
  Book -.-> Dirty
```

## The path

1. **`src/stores/grades.ts`** with `book = ref(createGradeBook())` and the access functions:

   | Function | Purpose |
   | --- | --- |
   | `gradesForSubject(subjectId)` | a subject's grades, in trainee order |
   | `gradeMapForSubject(subjectId)` | the same data as an object — a **shallow copy** for the draft |
   | `gradeOf(subjectId, studentId)` | a single grade |
   | `saveSubject(subjectId, draft)` | commits an entire draft — only values that pass `isGrade` |
   | `gradedCountBySubject` | `computed`: subject ID → number of grades assigned |

   `gradeMapForSubject` deliberately returns a copy. Without it, every keystroke in the form
   would mutate the store directly — and "discard" would be impossible.

   `saveSubject` is **one** call instead of many individual setters. One write later means
   exactly one `localStorage` write too ([chapter 12](12-localstorage-composable.md)).

2. **The draft in `GradeEntryView`:**

   ```ts
   const draft = ref<Record<string, Grade | null>>({})
   const savedAt = ref<Date | null>(null)

   function loadDraft() {
     draft.value = gradesStore.gradeMapForSubject(props.subjectId)
     savedAt.value = null
   }
   ```

3. **The watcher, without which the view is broken:**

   ```ts
   watch(() => props.subjectId, loadDraft, { immediate: true })
   ```

   Switch from `/lecturer/subjects/f02` to `/f03` and the component gets **reused** —
   `<script setup>` doesn't run again, and the old draft stays put. You enter grades into the
   wrong subject. That's the bug [chapter 06](06-router-two-views.md) warned you about.

   Two pitfalls at once: `watch(props.subjectId, …)` does **not** work (you're passing the
   value, not the source), and without `immediate: true` everything's empty on first render.

4. **Derive `isDirty` instead of maintaining it:**

   ```ts
   const isDirty = computed(() =>
     students.some((s) => draft.value[s.id] !== gradesStore.gradeOf(props.subjectId, s.id)),
   )
   ```

   After saving, `isDirty` is `false` on its own — it compares against the store. You don't
   have to reset anything. That's the payoff from the rule in
   [Vue reactivity](../concepts/04-vue-reactivity.md): derive instead of maintaining.

5. **Three buttons:** *Clear*, *Discard* and *Save* (the last two active only when `isDirty`),
   and a hint reading "Unsaved changes" or "Saved at HH:MM:SS". *Discard* simply calls
   `loadDraft` again.

6. **The input fields** stay bare `<input type="number">`s for now, one per row, bound straight
   into the draft:

   ```vue
   <input v-model.number="draft[student.id]" type="number" min="1" max="5" />
   ```

   `.number` is a `v-model` modifier: it converts the text to a number on the way in. It's
   deliberately naive — type a 9 and the 9 sits in the draft. `saveSubject` filters it out on
   save because it only accepts what passes `isGrade`, but the draft itself is wrong. That's
   the gap [chapter 11](11-grade-input.md) closes.

   Each field gets an `aria-label` (`Assessment for Ahsoka Tano`), since there's no visible
   label per row.

7. **The list follows along.** `SubjectListView` now reads from the store —
   `const { gradedCountBySubject } = storeToRefs(gradesStore)` for the state, and
   `gradesStore.gradesForSubject(...)` for the function. Save in the form, and progress updates
   on the way back, with nothing to synchronize by hand. Both views lose their `createGradeBook()`
   call and the duplicated `gradesOf`.

### Polish

- The status hints are colored boxes: `rounded bg-amber-50 px-3 py-2 text-sm text-amber-800`
  for unsaved, the same with `emerald` for saved. A pale background with dark text of the same
  hue — the standard recipe for a readable notice.
- `disabled:opacity-50` and `disabled:cursor-not-allowed` on the buttons: one more variant
  prefix, this time for a state of the element itself.

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| A `9` in the field corrupts the draft | robust input is the next chapter | [Chapter 11](11-grade-input.md) |
| No "fill at random" | the draft has to exist first | [Chapter 11](11-grade-input.md) |
| Navigating away discards unsaved changes silently | `onBeforeRouteLeave` comes right up | [Chapter 11](11-grade-input.md) |
| A reload resets every grade to the seed | persistence gets its own chapter | [Chapter 12](12-localstorage-composable.md) |
| The store knows every subject for every person | with no academies there's no dividing line | [Chapter 15](15-four-academies.md) |
| Metrics computed by hand | `useGradeStats` bundles that | [Chapter 14](14-cohort-comparison-chart.md) |

## Review

- [ ] Open an empty subject, enter grades → "unsaved" appears
- [ ] The store is still **unchanged** (check the Vue devtools)
- [ ] *Discard* restores the old state
- [ ] *Save* → the hint changes, and the subject list shows the new progress
- [ ] Switching subjects via the list shows the **right** grades, not the previous ones
- [ ] Visiting `/lecturer/subjects/f03` directly shows the grades immediately, not empty fields

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "feat: save grades in the store, draft in the form"
```

## Further reading

- [Concepts: The instructor view](../concepts/10-instructor-view.md) — draft vs. saved state, the watcher in detail
- [Concepts: Pinia](../concepts/08-pinia.md) — setup stores
- `reference/src/stores/grades.ts` — the same functions, plus `rosterFor` for the academies

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/10-grades-store-and-draft/`](../../../steps/10-grades-store-and-draft/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/10-grades-store-and-draft
```

**3 new or changed, 0 deleted** (★ new, ✎ changed):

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
    StatTile.vue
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
    auth.ts
    grades.ts  ★ new
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue  ✎ changed
      SubjectListView.vue  ✎ changed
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

<details><summary><code>src/stores/grades.ts</code> — new</summary>

```ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { createGradeBook, students, subjects } from '@/data/seed'
import { isGrade } from '@/lib/grades'
import type { Grade, StudentId, SubjectId } from '@/types/domain'

/**
 * The grade book as shared state: list and form read from the same place,
 * so a save in the form shows up in the list without any syncing by hand.
 */
export const useGradesStore = defineStore('grades', () => {
  const book = ref(createGradeBook())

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
  }
})
```

</details>

<details><summary><code>src/views/lecturer/GradeEntryView.vue</code> — changed</summary>

```vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { students, subjects } from '@/data/seed'
import { useGradesStore } from '@/stores/grades'
import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
import { GRADES, type Grade, type StudentId } from '@/types/domain'
import StatTile from '@/components/StatTile.vue'

// Comes from the route (`props: true` in the router).
const props = defineProps<{ subjectId: string }>()

const gradesStore = useGradesStore()

/**
 * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
 * must not crash the view. `undefined` means: no such subject.
 */
const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))

/**
 * The draft is a LOCAL copy, not store state. Typing changes only the draft;
 * "Save" writes it into the store in one go.
 */
const draft = ref<Record<StudentId, Grade | null>>({})
const savedAt = ref<Date | null>(null)

function loadDraft() {
  draft.value = gradesStore.gradeMapForSubject(props.subjectId)
  savedAt.value = null
}

// `immediate: true` runs the watcher once right away - so the draft is filled
// on the first render. Without the watcher, switching from f02 to f03 would
// keep the old draft: the route changes, but Vue reuses the component.
watch(() => props.subjectId, loadDraft, { immediate: true })

/** Grades in roster order - the input for the metrics. */
const draftGrades = computed(() => students.map((student) => draft.value[student.id] ?? null))

/** Does the draft differ from the saved state? Derived, never maintained. */
const isDirty = computed(() =>
  students.some(
    (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
  ),
)

function clearAll() {
  draft.value = Object.fromEntries(students.map((student) => [student.id, null]))
}

function save() {
  gradesStore.saveSubject(props.subjectId, draft.value)
  savedAt.value = new Date()
}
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

    <div class="grid gap-4 sm:grid-cols-2">
      <StatTile label="Assessed" :value="`${gradedCount(draftGrades)} / ${students.length}`" />
      <StatTile label="Average" :value="formatAverage(average(draftGrades))" />
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
        @click="clearAll"
      >
        Clear
      </button>
      <button
        type="button"
        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200 disabled:opacity-50"
        :disabled="!isDirty"
        @click="loadDraft"
      >
        Discard
      </button>
      <button
        type="button"
        class="rounded bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="!isDirty"
        @click="save"
      >
        Save
      </button>
    </div>

    <p v-if="isDirty" class="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
      Unsaved changes.
    </p>
    <p v-else-if="savedAt" class="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
      Saved at {{ savedAt.toLocaleTimeString() }}.
    </p>

    <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      <li
        v-for="student in students"
        :key="student.id"
        class="flex items-center justify-between px-4 py-2"
      >
        <span>
          {{ student.lastName }}, {{ student.firstName }}
          <span class="ml-2 text-xs text-slate-400 tabular-nums">
            {{ student.matriculationNumber }}
          </span>
        </span>
        <!--
          Bare for now: a 9 gets straight into the draft (saveSubject filters
          it out again). Chapter 11 replaces this with GradeInput.
        -->
        <input
          v-model.number="draft[student.id]"
          type="number"
          min="1"
          max="5"
          :aria-label="`Assessment for ${student.firstName} ${student.lastName}`"
          class="w-16 rounded border border-slate-300 px-2 py-1 text-center tabular-nums"
        />
      </li>
    </ul>

    <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
      <span v-for="grade in GRADES" :key="grade">
        {{ grade }}: {{ distribution(draftGrades)[grade] }}×
      </span>
    </p>
  </div>
</template>
```

</details>

<details><summary><code>src/views/lecturer/SubjectListView.vue</code> — changed</summary>

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { students, subjects } from '@/data/seed'
import { useGradesStore } from '@/stores/grades'
import { average, formatAverage } from '@/lib/grades'
import StatTile from '@/components/StatTile.vue'

const gradesStore = useGradesStore()
const { gradedCountBySubject } = storeToRefs(gradesStore)

/**
 * A row is more than a subject: it carries progress and average along with
 * it. That enrichment belongs in a `computed`, not in the template - there it
 * would run again on every render.
 */
const rows = computed(() =>
  subjects.map((subject) => {
    const graded = gradedCountBySubject.value[subject.id] ?? 0

    return {
      subject,
      graded,
      isComplete: graded === students.length,
      average: average(gradesStore.gradesForSubject(subject.id)),
    }
  }),
)

const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
const totalAverage = computed(() =>
  average(subjects.flatMap((subject) => gradesStore.gradesForSubject(subject.id))),
)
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

<!-- listing:end -->
