# Chapter 05 — The subject list

> **Time:** about 1–1.5 h
> **Concepts:** [Domain model](../concepts/06-domain-model.md)

## Where you stand

The seed data contains six subjects and ten trainees, and `lib/grades.ts` does the calculations. The
page, however, only ever shows the one subject that is fixed in the source code.

## What's new

You add an overview of **all** subjects in a table that shows how far each one has been assessed and
what its average is. A click switches to the chosen subject. For now we remember the choice in a
`ref` and do without a router, so that you can feel what that approach is missing.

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

Two files change: `src/data/seed.ts` (one line becomes a sort key) and `src/App.vue` (script and
template are both rewritten). Type the code yourself; the text says why it looks the way it does.

> **If something doesn't match.** Save and look at the browser after each step. If your page differs
> from what the text promises, run `scripts/compare.sh 05` in the tutorial repository: it opens each
> file that differs next to the snapshot, yours on the left. Only if you're completely stuck, copy a
> single file with `scripts/compare.sh 05 --copy src/App.vue`.
> More in [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Sort the subjects in `seed.ts`.** The subjects should be ordered by semester and, within a
   semester, by their number. Sorting is a property of the data, so it belongs in `seed.ts` and not in
   the view. Instead of writing a comparison with two stages, you can build a single sort key. In
   `src/data/seed.ts`, replace the line `export const subjects = …` with this:

   **✎ `src/data/seed.ts`** — changed
   <!-- from: tutorial/steps/05-subject-list/src/data/seed.ts -->
   ```ts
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
   ```

   The semester dominates the result, because its contribution is always larger than anything the
   subject number can add. Using `sortKey` above the place where it is defined works because
   JavaScript makes `function` declarations available in the whole module.

   **Try it:** once the table exists (step 5), swap `a` and `b` in the comparison, so that it reads
   `sortKey(b) - sortKey(a)`. The table now starts with the highest semester. Why does a single
   subtraction decide the order, and what would break if the multiplier `1000` were `1` and a subject
   had the number `f12`? Put everything back afterwards.

2. **Prepare the rows.** Now `src/App.vue`. Open it and rework the `<script setup>` part. The imports
   stay except for one change: `SubjectId` is new. Delete the constants `subjectId`, `subject`, `grades`
   and `stats`, because the page no longer shows one fixed subject. `book` stays. After `book`, add the
   helper `gradesOf(subjectId)`, which collects the grades of one subject in the order of the trainee
   list. It is the single line from chapter 04, now turned into a function because the table needs it
   for every subject:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/05-subject-list/src/App.vue -->
   ```ts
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
   ```

   A row of the table shows more than the subject itself, namely its progress and its average.
   Calculate these values once in a `computed` instead of in the template, where the calculation
   would run again every time the page is drawn:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/05-subject-list/src/App.vue -->
   ```ts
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
   ```

   **Try it:** add `console.log('gradesOf', subjectId)` as the first line of `gradesOf`, save, and open
   the browser console. Then click around. Once the table works you will see how rarely the rows are
   recalculated, and that is the point of a `computed`.

3. **Add the key figures.** The page shows the number of subjects, the number of subjects that are not
   yet fully assessed and the overall average. For the last one, `flatMap` is the right tool, because
   it combines the grades of all subjects into one list, to which you can then apply `average`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/05-subject-list/src/App.vue -->
   ```ts
         isComplete: graded === students.length,
         average: average(grades),
       }
     }),
   )

   const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)

   // flatMap: one list of every grade across every subject, then one average.
   const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
   ```

4. **Remember the selection.** While `selectedId` is `null`, the page shows the list. Otherwise it
   shows the grades of the chosen subject together with a button that leads back. Add this at the end
   of the script, above `</script>`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/05-subject-list/src/App.vue -->
   ```ts
   // flatMap: one list of every grade across every subject, then one average.
   const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))

   // The selection lives in a ref. A reload forgets it - chapter 06 fixes that.
   const selectedId = ref<SubjectId | null>(null)

   const selected = computed(() => subjects.find((subject) => subject.id === selectedId.value))
   const selectedGrades = computed(() => (selectedId.value === null ? [] : gradesOf(selectedId.value)))
   ```

   The script is done. Until you have replaced the template in the next two steps, the page shows an
   error, because the old template still talks about `subject` and `stats`. That's expected.

5. **Build the list.** Replace the whole `<template>` with the list view. We use a real `<table>` with
   `<thead>` and `<tbody>`, because this *is* tabular data and screen readers can then announce rows
   and columns properly. Each row needs `:key="row.subject.id"`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/05-subject-list/src/App.vue -->
   ```vue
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
   ```

   The columns are the subject (name, short name and ECTS), the semester, the progress
   (`graded / total`), the average and the button. `v-if` and `v-else` sit on a `<template>` element
   here, which groups several elements without adding one of its own to the page.

6. **Build the detail view.** Directly below the closing `</template>` of the list, still inside
   `<main>`, add the second branch. It shows the grades of the chosen subject, one line per trainee,
   and under them how often each grade occurs:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/05-subject-list/src/App.vue -->
   ```vue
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

   Save. The table should now list the subjects, and a click on *Assess* shows the trainees.

   **Try it:** empty the `PREFILLED` object in `seed.ts` and watch the overall average become `–`.
   Then give a third subject a few grades and see its progress turn from amber to green once all ten
   are in.

### Polish

The classes in the template make the table readable without a design system. The `<table>` uses
`w-full text-left text-sm`, the header row is `text-slate-500` with a bottom border, and the body uses
`divide-y divide-slate-200` for lines between the rows. `hover:bg-slate-100` on each row quietly
shows which row a button belongs to. The progress cell is coloured according to its state with a
condition in `:class`. You can use `class` and `:class` on the same element, and Vue combines them. The
buttons get `text-sky-700 hover:underline`, so that they look like links, which fits because they
navigate.

Resist the urge to add more colours and styling for now. That work only pays off once you know which
components the app actually needs, which is the subject of [chapter 17](17-tailwind-layout.md).

## What's still simplified

The list works, but some of its decisions are temporary.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| The chosen subject is kept in a `ref` and not in the URL. | You will see for yourself why that is not enough. | [Chapter 06](06-router-two-views.md) |
| The list and the detail view share one file. | Two separate views need a router first. | [Chapter 06](06-router-two-views.md) |
| The grade book is a local variable in `App.vue`. | A shared store comes later. | [Chapter 10](10-grades-store-and-draft.md) |
| Everyone sees every subject. | There is no sign-in yet. | [Chapter 08](08-auth-store.md), [Chapter 15](15-four-academies.md) |
| The table is a plain `<table>`. | A reusable table component only pays off with several tables. | [Chapter 16](16-base-components.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] The table lists six subjects, ordered by semester.
- [ ] Two subjects show `10 / 10` and four show `0 / 10`.
- [ ] The overall average is plausible, and it becomes `–` if you empty `PREFILLED`.
- [ ] Clicking *Assess* shows the ten trainees for that subject.
- [ ] Now notice what is **missing**. If you reload while looking at a subject, you land on the list
      again, and you cannot send anyone a link to a subject. This is the reason for
      [chapter 06](06-router-two-views.md).

## Commit

The app now gives an overview of all subjects, so save this state before you continue.

```bash
git add -A && git commit -m "feat: subject list with progress and average"
```

## Further reading

- [Concepts: Domain model](../concepts/06-domain-model.md) covers the sample data, sort keys and how
  to calculate with assessments.
- `reference/src/views/lecturer/SubjectListView.vue` uses the same idea of prepared rows, together
  with a store and the academies.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/05-subject-list/`](../../steps/05-subject-list/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 05
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/05-subject-list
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
    seed.ts .......... ✎ changed
    students.ts
    subjects.ts
  lib/
    grades.ts
  types/
    domain.ts
  App.vue ............ ✎ changed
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

<details open><summary><code>src/data/seed.ts</code> — changed</summary>

```diff
 import type { Grade, GradeBook } from '@/types/domain'
 import { STUDENTS } from './students'
 import { SUBJECTS } from './subjects'
 
 /** Alphabetical by last name. The prefilled grades below follow this order. */
 export const students = [...STUDENTS].sort((a, b) => a.lastName.localeCompare(b.lastName, 'en'))
 
-/** By semester. */
-export const subjects = [...SUBJECTS].sort((a, b) => a.semester - b.semester)
+/**
+ * By semester, and within a semester by number. One sort key instead of a
+ * two-step comparator: the semester dominates, because its contribution
+ * (x 1000) is always larger than anything the number can add.
+ */
+export const subjects = [...SUBJECTS].sort((a, b) => sortKey(a) - sortKey(b))
+
+function sortKey(subject: { semester: number; id: string }): number {
+  return subject.semester * 1000 + Number(subject.id.slice(1))
+}
 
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

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed, ref } from 'vue'
 import { createGradeBook, students, subjects } from '@/data/seed'
 import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
-import { GRADES } from '@/types/domain'
+import { GRADES, type SubjectId } from '@/types/domain'
 import GradeBadge from '@/components/GradeBadge.vue'
 import StatTile from '@/components/StatTile.vue'
 
-// Hardcoded for one more chapter: chapter 05 lets you pick a subject.
-const subjectId = 'f01'
-
 const book = ref(createGradeBook())
-const subject = subjects.find((entry) => entry.id === subjectId)
 
-/** One grade per trainee, in roster order. */
-const grades = computed(() =>
-  students.map((student) => book.value[subjectId]?.[student.id] ?? null),
+/** All grades of one subject, in roster order. */
+function gradesOf(subjectId: SubjectId) {
+  return students.map((student) => book.value[subjectId]?.[student.id] ?? null)
+}
+
+/**
+ * A row is more than a subject: it carries progress and average along with
+ * it. That enrichment belongs in a `computed`, not in the template - there it
+ * would run again on every render.
+ */
+const rows = computed(() =>
+  subjects.map((subject) => {
+    const grades = gradesOf(subject.id)
+    const graded = gradedCount(grades)
+
+    return {
+      subject,
+      graded,
+      isComplete: graded === students.length,
+      average: average(grades),
+    }
+  }),
 )
 
-const stats = computed(() => ({
-  graded: gradedCount(grades.value),
-  average: average(grades.value),
-  distribution: distribution(grades.value),
-}))
+const openCount = computed(() => rows.value.filter((row) => !row.isComplete).length)
+
+// flatMap: one list of every grade across every subject, then one average.
+const totalAverage = computed(() => average(subjects.flatMap((subject) => gradesOf(subject.id))))
+
+// The selection lives in a ref. A reload forgets it - chapter 06 fixes that.
+const selectedId = ref<SubjectId | null>(null)
+
+const selected = computed(() => subjects.find((subject) => subject.id === selectedId.value))
+const selectedGrades = computed(() => (selectedId.value === null ? [] : gradesOf(selectedId.value)))
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
-    <div>
-      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
-      <p v-if="subject" class="mt-1 text-slate-500">
-        {{ subject.name }} · {{ subject.shortName }} · semester {{ subject.semester }}
-      </p>
-    </div>
+    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
 
-    <div class="grid gap-4 sm:grid-cols-2">
-      <StatTile label="Assessed" :value="`${stats.graded} / ${students.length}`" />
-      <StatTile label="Average" :value="formatAverage(stats.average)" />
-    </div>
+    <!-- The list -->
+    <template v-if="selected === undefined">
+      <div class="grid gap-4 sm:grid-cols-3">
+        <StatTile label="Subjects" :value="String(subjects.length)" />
+        <StatTile
+          label="Open"
+          :value="String(openCount)"
+          :hint="openCount === 0 ? 'all assessed' : 'not fully assessed yet'"
+        />
+        <StatTile label="Overall average" :value="formatAverage(totalAverage)" />
+      </div>
 
-    <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
-      <li
-        v-for="(student, index) in students"
-        :key="student.id"
-        class="flex items-center justify-between px-4 py-2"
-      >
-        <span>
-          {{ student.lastName }}, {{ student.firstName }}
-          <span class="ml-2 text-xs text-slate-400 tabular-nums">
-            {{ student.matriculationNumber }}
+      <table class="w-full text-left text-sm">
+        <thead class="border-b border-slate-300 text-slate-500">
+          <tr>
+            <th class="py-2 pr-4 font-medium">Subject</th>
+            <th class="py-2 pr-4 font-medium">Semester</th>
+            <th class="py-2 pr-4 font-medium">Progress</th>
+            <th class="py-2 pr-4 text-right font-medium">Ø</th>
+            <th class="py-2"></th>
+          </tr>
+        </thead>
+        <tbody class="divide-y divide-slate-200">
+          <tr v-for="row in rows" :key="row.subject.id" class="hover:bg-slate-100">
+            <td class="py-3 pr-4">
+              <div class="font-medium">{{ row.subject.name }}</div>
+              <div class="text-xs text-slate-500">
+                {{ row.subject.shortName }} · {{ row.subject.ects }} ECTS
+              </div>
+            </td>
+            <td class="py-3 pr-4 text-slate-500 tabular-nums">{{ row.subject.semester }}</td>
+            <td
+              class="py-3 pr-4 tabular-nums"
+              :class="row.isComplete ? 'text-emerald-700' : 'text-amber-700'"
+            >
+              {{ row.graded }} / {{ students.length }}
+            </td>
+            <td class="py-3 pr-4 text-right tabular-nums">{{ formatAverage(row.average) }}</td>
+            <td class="py-3 text-right">
+              <button
+                type="button"
+                class="font-medium text-sky-700 hover:underline"
+                @click="selectedId = row.subject.id"
+              >
+                {{ row.isComplete ? 'Edit' : 'Assess' }}
+              </button>
+            </td>
+          </tr>
+        </tbody>
+      </table>
+    </template>
+
+    <!-- One subject -->
+    <template v-else>
+      <div>
+        <button
+          type="button"
+          class="text-sm text-slate-500 hover:underline"
+          @click="selectedId = null"
+        >
+          ← All subjects
+        </button>
+        <h2 class="mt-1 text-2xl font-semibold">{{ selected.name }}</h2>
+        <p class="text-sm text-slate-500">
+          {{ selected.shortName }} · semester {{ selected.semester }} · {{ selected.ects }} ECTS
+        </p>
+      </div>
+
+      <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
+        <li
+          v-for="(student, index) in students"
+          :key="student.id"
+          class="flex items-center justify-between px-4 py-2"
+        >
+          <span>
+            {{ student.lastName }}, {{ student.firstName }}
+            <span class="ml-2 text-xs text-slate-400 tabular-nums">
+              {{ student.matriculationNumber }}
+            </span>
           </span>
-        </span>
-        <GradeBadge :grade="grades[index] ?? null" />
-      </li>
-    </ul>
+          <GradeBadge :grade="selectedGrades[index] ?? null" />
+        </li>
+      </ul>
 
-    <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
-      <span v-for="grade in GRADES" :key="grade"
-        >{{ grade }}: {{ stats.distribution[grade] }}×</span
-      >
-    </p>
+      <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
+        <span v-for="grade in GRADES" :key="grade">
+          {{ grade }}: {{ distribution(selectedGrades)[grade] }}×
+        </span>
+      </p>
+    </template>
   </main>
 </template>
```

</details>

<!-- listing:end -->
