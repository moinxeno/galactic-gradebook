# Chapter 10 — Recording and saving assessments

> **Time:** about 1.5–2 h
> **Concepts:** [Pinia](../concepts/08-pinia.md),
> [Drafts and derived state](../concepts/10-drafts-and-derived-state.md)

## Where you stand

You have a sign-in, protected routes, a subject list and a view for a single subject. However, each
view builds its own read-only grade book with `createGradeBook()`. The list has no idea what happens
in the other view, and that view cannot change anything yet.

## What's new

You introduce a `grades` store as the single source of truth that both views share. You also add a
**draft** to the form: a local copy of the grades that moves into the store only when the instructor
saves. This lets people try things out and change their mind.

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

Three files change: you create `src/stores/grades.ts`, and you rework `GradeEntryView.vue` and
`SubjectListView.vue` under `src/views/lecturer/`. Type the code yourself; the text says why it looks
the way it does.

> **If something doesn't match.** Run `scripts/compare.sh 10` in the tutorial repository: it opens
> each file that differs next to the snapshot, yours on the left. Only if you're completely stuck, copy
> a single file with `scripts/compare.sh 10 --copy src/stores/grades.ts`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Create `src/stores/grades.ts`** with `book = ref(createGradeBook())` and functions to access it:

   | Function | Purpose |
   | --- | --- |
   | `gradesForSubject(subjectId)` | Returns the grades of a subject in the order of the trainees. |
   | `gradeMapForSubject(subjectId)` | Returns the same data as an object, as a **shallow copy** for the draft. |
   | `gradeOf(subjectId, studentId)` | Returns a single grade. |
   | `saveSubject(subjectId, draft)` | Takes over a complete draft, accepting only values that pass `isGrade`. |
   | `gradedCountBySubject` | A `computed` that maps each subject ID to the number of assigned grades. |

   Start with the state and the three functions that read it:

   **★ `src/stores/grades.ts`** — new file
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/stores/grades.ts -->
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
   ```

   It matters that `gradeMapForSubject` returns a copy. Without it, every keystroke in the form would
   change the store directly, and there would be nothing left to go back to when someone wants to
   discard their changes.

   **Try it:** replace the last line of `gradeMapForSubject` with `return row` for a moment. Once the
   form works (step 7), type a grade without saving and look at the store in the Vue DevTools: it
   changes with every keystroke, and *Discard* no longer brings anything back. Then restore the copy.

   Continue directly below `gradeOf`, still inside the store function. Now the write path, the
   progress counter and the `return`:

   **★ `src/stores/grades.ts`**
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/stores/grades.ts -->
   ```ts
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

   Saving happens through **one** call to `saveSubject` rather than many small ones. Later, this also
   means that the data is written to `localStorage` exactly once
   ([chapter 12](12-localstorage-composable.md)).

2. **Use the store in `GradeEntryView`.** Open `src/views/lecturer/GradeEntryView.vue` and rework the
   top of the script. The view no longer builds its own `createGradeBook()`: it gets the store, and it
   needs `ref` and `watch`, the store, a few more helpers and `StatTile`. Replace the imports and the
   line `const book = createGradeBook()`:

   **✎ `src/views/lecturer/GradeEntryView.vue`** — changed
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/views/lecturer/GradeEntryView.vue -->
   ```ts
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
   ```

3. **Create the draft.** Below the `subject` computed, delete the old `grades` computed and put the
   draft in its place:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/views/lecturer/GradeEntryView.vue -->
   ```ts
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
   ```

4. **Add the watcher that reloads the draft.** Without it, the view is broken:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/views/lecturer/GradeEntryView.vue -->
   ```ts
     draft.value = gradesStore.gradeMapForSubject(props.subjectId)
     savedAt.value = null
   }

   // `immediate: true` runs the watcher once right away - so the draft is filled
   // on the first render. Without the watcher, switching from f02 to f03 would
   // keep the old draft: the route changes, but Vue reuses the component.
   watch(() => props.subjectId, loadDraft, { immediate: true })
   ```

   Remember from [chapter 06](06-router-two-views.md) that Vue keeps the same view when the router goes
   directly from one subject URL to another. The `<script setup>` block does not run again, so a draft
   that was loaded only once would stay in place, and an instructor could save the grades of one
   subject into another. Your app has no link that jumps between subjects like this yet, but the
   browser's history can do it, and a "next subject" link added later would do it as well. The watcher
   protects you in all of these cases.

   This line avoids two common mistakes. Writing `watch(props.subjectId, …)` does **not** work, because
   it passes the current value instead of a way to observe it. And without `immediate: true`, the
   watcher would only run after the first change, so the form would be empty at first.

5. **Derive what the view needs to know.** The metrics at the top now read the draft instead of the
   store, so you need the draft's grades as a list. The view also needs to know whether there are
   unsaved changes. Rather than setting a flag by hand, compare the draft with the store. Add both
   below the watcher, followed by the two functions the buttons will call:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/views/lecturer/GradeEntryView.vue -->
   ```ts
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
   ```

   After saving, `isDirty` becomes `false` by itself, because the draft and the store now agree. There
   is nothing you have to reset. This is the payoff of the rule from
   [Vue reactivity](../concepts/04-vue-reactivity.md): derive values instead of maintaining them.

   **Try it:** remove `{ immediate: true }` from the watcher and reload the page. The form is empty,
   because nothing loads the draft before the first change. Put it back.

6. **Add the key figures, the buttons and the status message.** In the template, directly below the
   block with the subject's name and above the `<ul>`, add three things. First the two tiles, which
   now read the draft. Then three buttons, *Clear*, *Discard* and *Save*, where the last two are only
   enabled while `isDirty` is true. *Discard* simply calls `loadDraft` again. Last, a short hint that
   shows either "Unsaved changes" or "Saved at HH:MM:SS":

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/views/lecturer/GradeEntryView.vue -->
   ```vue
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
   ```

7. **Replace the badges with input fields.** Now the list. The `v-for` no longer needs the `index`,
   because the fields are bound to the draft by trainee ID. Replace the `<GradeBadge>` line with a
   plain number input, bound directly to the draft, and let the distribution below read `draftGrades`
   instead of `grades`. Rewrite the `<ul>` and the `<p>` below it like this:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/views/lecturer/GradeEntryView.vue -->
   ```vue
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
   ```

   `.number` is a modifier of `v-model` that converts the text into a number. The field is
   deliberately naive: if you type a 9, the draft contains a 9. `saveSubject` filters it out when you
   save, because it only accepts values that pass `isGrade`, but until then the draft is wrong. This is
   the gap that [chapter 11](11-grade-input.md) closes.

   The `aria-label`, for example `Assessment for Ahsoka Tano`, is there because the rows have no
   visible label of their own, and a screen reader would otherwise not know which field it is reading.

   Save. Open a subject, type a few grades, press *Save*, and the hint changes.

8. **Let the list follow along.** `SubjectListView` now reads from the store as well, so that a save in
   the form shows up in the list. Open `src/views/lecturer/SubjectListView.vue` and replace the script.
   You take the state with `storeToRefs` and call `gradesStore.gradesForSubject(...)` for the
   function. Both views can now drop their `createGradeBook()` call and the duplicated helper:

   **✎ `src/views/lecturer/SubjectListView.vue`** — changed
   <!-- from: tutorial/steps/10-grades-store-and-draft/src/views/lecturer/SubjectListView.vue -->
   ```ts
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
   ```

   The template of the list stays as it is. When you save in the form and go back, the progress is
   already up to date, without any code that copies values between views.

### Polish

The status messages are coloured boxes: `rounded bg-amber-50 px-3 py-2 text-sm text-amber-800` for
unsaved changes, and the same with `emerald` for a successful save. A pale background with dark text of
the same hue is a reliable recipe for a notice that is easy to read. On the buttons,
`disabled:opacity-50` and `disabled:cursor-not-allowed` use another variant prefix, this time one that
reacts to a state of the element itself, so that users can see which actions are currently available.

## What's still simplified

Saving works, but the form is not yet robust.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| A `9` typed into a field ends up in the draft. | Robust input is the next chapter. | [Chapter 11](11-grade-input.md) |
| There is no way to fill the fields at random. | The draft had to exist first. | [Chapter 11](11-grade-input.md) |
| Leaving the page silently discards unsaved changes. | A guard for this comes right up. | [Chapter 11](11-grade-input.md) |
| A reload resets all grades to the sample data. | Saving data permanently gets its own chapter. | [Chapter 12](12-localstorage-composable.md) |
| The store knows all subjects for everyone. | Without academies there is no dividing line. | [Chapter 15](15-four-academies.md) |
| The key figures are calculated by hand. | A composable will bundle them. | [Chapter 14](14-cohort-comparison-chart.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] When you open a subject without grades and enter some, the hint about unsaved changes appears.
- [ ] The store is still **unchanged** at that point, which you can confirm in the Vue DevTools.
- [ ] *Discard* restores the previous grades.
- [ ] After *Save*, the hint changes and the subject list shows the new progress.
- [ ] Open `f01`, return to the list with the link *All subjects*, open `f04`, and then run
      `history.go(-2)` in the browser console. You jump directly back to `f01`, and the form shows the
      grades of `f01`, not those of `f04`.
- [ ] Opening `/lecturer/subjects/f01` directly shows its grades right away and not empty fields.

## Commit

Instructors can now record grades, which is a good state to save.

```bash
git add -A && git commit -m "feat: save grades in the store, draft in the form"
```

## Further reading

- [Concepts: Drafts and derived state](../concepts/10-drafts-and-derived-state.md) discusses the difference between
  the draft and the saved state and explains the watcher in detail.
- [Concepts: Pinia](../concepts/08-pinia.md) explains setup stores.
- `reference/src/stores/grades.ts` contains the same functions, extended by `rosterFor` for the
  academies.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/10-grades-store-and-draft/`](../../steps/10-grades-store-and-draft/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 10
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/10-grades-store-and-draft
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
    grades.ts ...............     ★ new
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue .... ✎ changed
      SubjectListView.vue ... ✎ changed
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

<details open><summary><code>src/views/lecturer/GradeEntryView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-import { computed } from 'vue'
+import { computed, ref, watch } from 'vue'
 import { RouterLink } from 'vue-router'
-import { createGradeBook, students, subjects } from '@/data/seed'
-import { distribution } from '@/lib/grades'
-import { GRADES } from '@/types/domain'
-import GradeBadge from '@/components/GradeBadge.vue'
+import { students, subjects } from '@/data/seed'
+import { useGradesStore } from '@/stores/grades'
+import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
+import { GRADES, type Grade, type StudentId } from '@/types/domain'
+import StatTile from '@/components/StatTile.vue'
 
 // Comes from the route (`props: true` in the router).
 const props = defineProps<{ subjectId: string }>()
 
-const book = createGradeBook()
+const gradesStore = useGradesStore()
 
 /**
  * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
  * must not crash the view. `undefined` means: no such subject.
  */
 const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))
 
-const grades = computed(() =>
-  students.map((student) => book[props.subjectId]?.[student.id] ?? null),
+/**
+ * The draft is a LOCAL copy, not store state. Typing changes only the draft;
+ * "Save" writes it into the store in one go.
+ */
+const draft = ref<Record<StudentId, Grade | null>>({})
+const savedAt = ref<Date | null>(null)
+
+function loadDraft() {
+  draft.value = gradesStore.gradeMapForSubject(props.subjectId)
+  savedAt.value = null
+}
+
+// `immediate: true` runs the watcher once right away - so the draft is filled
+// on the first render. Without the watcher, switching from f02 to f03 would
+// keep the old draft: the route changes, but Vue reuses the component.
+watch(() => props.subjectId, loadDraft, { immediate: true })
+
+/** Grades in roster order - the input for the metrics. */
+const draftGrades = computed(() => students.map((student) => draft.value[student.id] ?? null))
+
+/** Does the draft differ from the saved state? Derived, never maintained. */
+const isDirty = computed(() =>
+  students.some(
+    (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
+  ),
 )
+
+function clearAll() {
+  draft.value = Object.fromEntries(students.map((student) => [student.id, null]))
+}
+
+function save() {
+  gradesStore.saveSubject(props.subjectId, draft.value)
+  savedAt.value = new Date()
+}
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
 
+    <div class="grid gap-4 sm:grid-cols-2">
+      <StatTile label="Assessed" :value="`${gradedCount(draftGrades)} / ${students.length}`" />
+      <StatTile label="Average" :value="formatAverage(average(draftGrades))" />
+    </div>
+
+    <div class="flex flex-wrap items-center gap-2">
+      <button
+        type="button"
+        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
+        @click="clearAll"
+      >
+        Clear
+      </button>
+      <button
+        type="button"
+        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200 disabled:opacity-50"
+        :disabled="!isDirty"
+        @click="loadDraft"
+      >
+        Discard
+      </button>
+      <button
+        type="button"
+        class="rounded bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
+        :disabled="!isDirty"
+        @click="save"
+      >
+        Save
+      </button>
+    </div>
+
+    <p v-if="isDirty" class="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
+      Unsaved changes.
+    </p>
+    <p v-else-if="savedAt" class="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
+      Saved at {{ savedAt.toLocaleTimeString() }}.
+    </p>
+
     <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
       <li
-        v-for="(student, index) in students"
+        v-for="student in students"
         :key="student.id"
         class="flex items-center justify-between px-4 py-2"
       >
         <span>
           {{ student.lastName }}, {{ student.firstName }}
           <span class="ml-2 text-xs text-slate-400 tabular-nums">
             {{ student.matriculationNumber }}
           </span>
         </span>
-        <GradeBadge :grade="grades[index] ?? null" />
+        <!--
+          Bare for now: a 9 gets straight into the draft (saveSubject filters
+          it out again). Chapter 11 replaces this with GradeInput.
+        -->
+        <input
+          v-model.number="draft[student.id]"
+          type="number"
+          min="1"
+          max="5"
+          :aria-label="`Assessment for ${student.firstName} ${student.lastName}`"
+          class="w-16 rounded border border-slate-300 px-2 py-1 text-center tabular-nums"
+        />
       </li>
     </ul>
 
     <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
       <span v-for="grade in GRADES" :key="grade">
-        {{ grade }}: {{ distribution(grades)[grade] }}×
+        {{ grade }}: {{ distribution(draftGrades)[grade] }}×
       </span>
     </p>
   </div>
 </template>
```

</details>

<details open><summary><code>src/views/lecturer/SubjectListView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed } from 'vue'
 import { RouterLink } from 'vue-router'
-import { createGradeBook, students, subjects } from '@/data/seed'
-import { average, formatAverage, gradedCount } from '@/lib/grades'
-import type { SubjectId } from '@/types/domain'
+import { storeToRefs } from 'pinia'
+import { students, subjects } from '@/data/seed'
+import { useGradesStore } from '@/stores/grades'
+import { average, formatAverage } from '@/lib/grades'
 import StatTile from '@/components/StatTile.vue'
 
-// Read-only for now - both views build their own copy. Chapter 10 moves the
-// grade book into a store that both share.
-const book = createGradeBook()
-
-function gradesOf(subjectId: SubjectId) {
-  return students.map((student) => book[subjectId]?.[student.id] ?? null)
-}
+const gradesStore = useGradesStore()
+const { gradedCountBySubject } = storeToRefs(gradesStore)
 
+/**
+ * A row is more than a subject: it carries progress and average along with
+ * it. That enrichment belongs in a `computed`, not in the template - there it
+ * would run again on every render.
+ */
 const rows = computed(() =>
   subjects.map((subject) => {
-    const grades = gradesOf(subject.id)
-    const graded = gradedCount(grades)
+    const graded = gradedCountBySubject.value[subject.id] ?? 0
 
     return {
       subject,
       graded,
       isComplete: graded === students.length,
-      average: average(grades),
+      average: average(gradesStore.gradesForSubject(subject.id)),
     }
   }),
 )
 
 const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
-const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
+const totalAverage = computed(() =>
+  average(subjects.flatMap((subject) => gradesStore.gradesForSubject(subject.id))),
+)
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
