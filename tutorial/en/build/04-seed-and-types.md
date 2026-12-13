# Chapter 04 — Getting the data out of the view

> **Time:** about 1.5–2.5 h
> **Concepts:** [TypeScript](../concepts/03-typescript.md),
> [Domain model](../concepts/06-domain-model.md)

## Where you stand

You can show, add and remove grades. However, these grades belong to nothing. There is no subject,
no person and no type that would forbid a 9.

## What's new

You give the application a data model. The types go into `src/types/`, the master data into
`src/data/` and the calculations into `src/lib/`. For now there is **one** academy, the Jedi Temple,
with ten trainees and six subjects. Separating data and logic from the view is what makes the rest of
the tutorial possible, because many views will need the same data.

```mermaid
flowchart TD
  App["App.vue"] --> Seed["+ data/seed.ts"]
  App --> Lib["+ lib/grades.ts"]
  Seed --> Students["+ data/students.ts"]
  Seed --> Subjects["+ data/subjects.ts"]
  Seed --> Types["+ types/domain.ts"]
  Lib --> Types
  App --> Badge["GradeBadge.vue"]
  App --> Tile["StatTile.vue"]
  classDef new stroke-width:3px
  class Seed,Lib,Students,Subjects,Types new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 04` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 04 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Set up the `@/` alias.** From now on, files import each other across folders, and paths such as
   `../../types/domain` quickly become hard to read. The alias `@/` stands for the `src` folder. You
   have to declare it in two places, because two different tools read your imports. The first is
   `vite.config.ts`, since Vite resolves the imports when it serves and bundles your code:

   Add the import and the alias:

   **✎ `vite.config.ts`** — changed
   <!-- from: tutorial/steps/04-seed-and-types/vite.config.ts -->
   ```ts
   import { fileURLToPath, URL } from 'node:url'

   …
   import vueDevTools from 'vite-plugin-vue-devtools'

   // https://vite.dev/config/
   export default defineConfig({
     plugins: [vue(), vueDevTools(), tailwindcss()],
     resolve: {
       alias: {
         // `@/types/domain` instead of `../../types/domain`. tsconfig.app.json
         // needs the same mapping under `paths` - Vite resolves the imports,
         // TypeScript checks them, and each one only reads its own config.
         '@': fileURLToPath(new URL('./src', import.meta.url)),
       },
     },
   ```

   The second is `tsconfig.app.json`, since TypeScript checks the imports and knows nothing about
   Vite's settings:

   Add the `paths` entry (inside `compilerOptions`):

   **✎ `tsconfig.app.json`** — changed
   <!-- from: tutorial/steps/04-seed-and-types/tsconfig.app.json -->
   ```json
       /* Linting */
       "noUnusedLocals": true,
       "noUnusedParameters": true,
       "erasableSyntaxOnly": true,
       "noFallthroughCasesInSwitch": true,
       // `list[i]` and `record[key]` may be undefined - make the compiler say so.
       "noUncheckedIndexedAccess": true,

       /* The @/ alias - the same mapping as resolve.alias in vite.config.ts */
       "paths": {
         "@/*": ["./src/*"]
       }
     },
   ```

   If you forget one of the two, you get a confusing mismatch: the app runs but `type-check` fails, or
   the other way round. The block above also contains a second option, `"noUncheckedIndexedAccess": true`. With this option, TypeScript treats `list[i]` and
   `record[key]` as *possibly `undefined`*, which is the truth, and it makes you handle that case.
   The [TypeScript](../concepts/03-typescript.md) page explains the option.

2. **Describe the data in `src/types/domain.ts`.** These types are the core of the application. They
   do **not** include an academy yet:

   **★ `src/types/domain.ts`** — new file
   <!-- from: tutorial/steps/04-seed-and-types/src/types/domain.ts -->
   ```ts
   export interface Identifiable {
     readonly id: string
   }

   export type Grade = 1 | 2 | 3 | 4 | 5

   /** The same values at runtime - for loops and charts. */
   export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]

   export interface Student extends Identifiable {
     readonly firstName: string
     readonly lastName: string
     readonly matriculationNumber: string
   }

   export interface Subject extends Identifiable {
     readonly name: string
     readonly shortName: string
     readonly semester: number
     readonly ects: number
   }

   export type SubjectId = string
   export type StudentId = string

   /** Subject -> trainee -> grade. `null` means "not assessed yet". */
   export type GradeBook = Record<SubjectId, Record<StudentId, Grade | null>>
   ```

   From now on, `const g: Grade = 7` is a compile error. This is the real benefit of the chapter: not
   the data itself, but the fact that invalid values can no longer be created without the compiler
   complaining.

   **Try it:** add the line `const g: Grade = 7` to the script of `App.vue` (and import `Grade`), then run
   `npm run type-check`. Read the error, and remove the line again.

   You may wonder why a missing assessment is `null` rather than `undefined` or `0`. `undefined`
   could not be told apart from a key that does not exist at all, and `0` invites someone to include
   it in a calculation by accident. The [Domain model](../concepts/06-domain-model.md) page discusses
   this choice in detail.

3. **Add ten trainees in `src/data/students.ts`.** Use these names, since inventing them yourself would teach you nothing. The matriculation number is generated from the
   position in the list:

   **★ `src/data/students.ts`** — new file
   <!-- from: tutorial/steps/04-seed-and-types/src/data/students.ts -->
   ```ts
   import type { Student } from '@/types/domain'

   /** Ten trainees of the Jedi Temple. More academies follow in chapter 15. */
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
     // 2400001, 2400002, ... - padStart pads with zeros on the left.
     matriculationNumber: `24${String(index + 1).padStart(5, '0')}`,
   }))
   ```

   We write `as const satisfies …` instead of adding a type annotation with `:`. The compiler still
   checks that every entry has the right shape, but it also remembers the exact literal values. The
   [TypeScript](../concepts/03-typescript.md) page explains why that difference matters.

4. **Add six subjects in `src/data/subjects.ts`.** Each subject has a `name`, a `shortName`, a
   `semester` and its `ects` credits, spread across four semesters. Use the same `as const satisfies` pattern:

   **★ `src/data/subjects.ts`** — new file
   <!-- from: tutorial/steps/04-seed-and-types/src/data/subjects.ts -->
   ```ts
   import type { Subject } from '@/types/domain'

   /**
    * Six subjects across four semesters.
    *
    * `satisfies` instead of `: readonly Subject[]`: the compiler checks the
    * structure against `Subject`, but keeps the narrow literal types.
    */
   export const SUBJECTS = [
     { id: 'f01', name: 'Force Control', shortName: 'MK', semester: 1, ects: 6 },
     { id: 'f02', name: 'Lightsaber Forms I', shortName: 'LSF1', semester: 1, ects: 6 },
     { id: 'f03', name: 'Meditation and Mindfulness', shortName: 'MED', semester: 2, ects: 4 },
     { id: 'f04', name: 'History of the Order', shortName: 'GDO', semester: 2, ects: 4 },
     { id: 'f05', name: 'Galactic Diplomacy', shortName: 'DIP', semester: 3, ects: 5 },
     { id: 'f06', name: 'Mind Influence', shortName: 'GED', semester: 4, ects: 5 },
   ] as const satisfies readonly Subject[]
   ```

5. **Create `src/data/seed.ts`.** This file is the single entry point for everything that is data.
   Other parts of the app import from here, so they do not need to know how the data is organised
   behind it:

   **★ `src/data/seed.ts`** — new file
   <!-- from: tutorial/steps/04-seed-and-types/src/data/seed.ts -->
   ```ts
   import type { Grade, GradeBook } from '@/types/domain'
   import { STUDENTS } from './students'
   import { SUBJECTS } from './subjects'

   export const students = [...STUDENTS].sort((a, b) => a.lastName.localeCompare(b.lastName, 'en'))
   export const subjects = [...SUBJECTS].sort((a, b) => a.semester - b.semester)

   /** Two subjects are fully graded, four still empty - otherwise there's nothing to see. */
   const PREFILLED: Partial<Record<string, readonly Grade[]>> = {
     f01: [2, 3, 1, 2, 4, 2, 3, 1, 3, 2],
     f04: [3, 2, 2, 4, 3, 1, 2, 3, 5, 3],
   }

   /**
    * A function, not a constant: every call returns a fresh object.
    * Otherwise store and tests would later share the same reference.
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

   Pay attention to `createGradeBook`. It is a function rather than a constant, so that every caller
   receives its own fresh object. If it were a constant, a store and a test could later change the
   same object without anyone noticing.

6. **Collect the calculations in `src/lib/grades.ts`.** This file contains the rules of the
   application and imports **nothing from Vue**. These are the functions you need for now; a few more
   follow in later chapters:

   | Function | Returns |
   | --- | --- |
   | `isGrade(value: unknown): value is Grade` | A type guard that turns untrusted data into the narrow `Grade` type. |
   | `average(grades: readonly (Grade \| null)[])` | `number \| null`. Entries that are `null` do not count. |
   | `distribution(grades)` | A `Record<Grade, number>`, in which grades that never occur still show `0`. |
   | `gradedCount(grades)` | The number of grades that have actually been assigned. |
   | `formatGrade(grade)` | The grade as text, or `'–'` for `null`. |
   | `formatAverage(value)` | A text such as `'2,3'`, with one decimal place and a German decimal comma. |

   Write the file like this:

   **★ `src/lib/grades.ts`** — new file
   <!-- from: tutorial/steps/04-seed-and-types/src/lib/grades.ts -->
   ```ts
   import { GRADES, type Grade } from '@/types/domain'

   /** Distribution: how often each grade occurs. */
   export type GradeDistribution = Record<Grade, number>

   /**
    * Type guard from `unknown` to `Grade`.
    *
    * After `if (isGrade(x))`, TypeScript treats `x` as a `Grade` - the only clean
    * way to get from runtime data (form input, localStorage, an HTTP response)
    * into a narrow type.
    */
   export function isGrade(value: unknown): value is Grade {
     return typeof value === 'number' && GRADES.includes(value as Grade)
   }

   /** Display of a possibly missing grade. */
   export function formatGrade(grade: Grade | null): string {
     return grade === null ? '–' : String(grade)
   }

   /** German grade notation with one decimal place: 2.3333 -> "2,3". */
   export function formatAverage(value: number | null): string {
     return value === null ? '–' : value.toFixed(1).replace('.', ',')
   }

   /**
    * Average across all *assigned* grades. `null` entries don't count (they are
    * not 0, they simply don't exist).
    * Returns `null` when there is nothing to average - never NaN to the outside.
    */
   export function average(grades: readonly (Grade | null)[]): number | null {
     const given = grades.filter((grade): grade is Grade => grade !== null)
     if (given.length === 0) return null

     const sum = given.reduce((total, grade) => total + grade, 0)
     return sum / given.length
   }

   /** Counts per grade. Grades with no occurrence are in there with 0, not missing. */
   export function distribution(grades: readonly (Grade | null)[]): GradeDistribution {
     const result = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } satisfies GradeDistribution

     for (const grade of grades) {
       if (grade !== null) result[grade] += 1
     }
     return result
   }

   /** Number of grades actually assigned. */
   export function gradedCount(grades: readonly (Grade | null)[]): number {
     return grades.reduce<number>((count, grade) => (grade === null ? count : count + 1), 0)
   }
   ```

   Keeping Vue out of this file is deliberate. Pure functions can be tested without any framework,
   which pays off in [chapter 19](19-tests-vitest.md). The
   [Domain model](../concepts/06-domain-model.md#why-vue-has-no-business-here) page explains the
   reasoning.

7. **Rework `App.vue`.** The hardcoded array goes away, and with it the interface for adding and
   removing grades from [chapter 03](03-raw-input.md). It has served its purpose, because from now on
   every grade belongs to a person, and grades will be entered row by row in
   [chapter 10](10-grades-store-and-draft.md). For now, choose one fixed subject
   (`const subjectId = 'f01'`), take its grades from `createGradeBook()` and list the trainees with
   their grades, name on the left and `GradeBadge` on the right. The key figures now come from `average`, `distribution` and `gradedCount`. Replace the whole file with this:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/04-seed-and-types/src/App.vue -->
   ```vue
   <script setup lang="ts">
   import { computed, ref } from 'vue'
   import { createGradeBook, students, subjects } from '@/data/seed'
   import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
   import { GRADES } from '@/types/domain'
   import GradeBadge from '@/components/GradeBadge.vue'
   import StatTile from '@/components/StatTile.vue'

   // Hardcoded for one more chapter: chapter 05 lets you pick a subject.
   const subjectId = 'f01'

   const book = ref(createGradeBook())
   const subject = subjects.find((entry) => entry.id === subjectId)

   /** One grade per trainee, in roster order. */
   const grades = computed(() =>
     students.map((student) => book.value[subjectId]?.[student.id] ?? null),
   )

   const stats = computed(() => ({
     graded: gradedCount(grades.value),
     average: average(grades.value),
     distribution: distribution(grades.value),
   }))
   </script>

   <template>
     <main class="mx-auto max-w-3xl space-y-6 p-8">
       <div>
         <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
         <p v-if="subject" class="mt-1 text-slate-500">
           {{ subject.name }} · {{ subject.shortName }} · semester {{ subject.semester }}
         </p>
       </div>

       <div class="grid gap-4 sm:grid-cols-2">
         <StatTile label="Assessed" :value="`${stats.graded} / ${students.length}`" />
         <StatTile label="Average" :value="formatAverage(stats.average)" />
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
         <span v-for="grade in GRADES" :key="grade"
           >{{ grade }}: {{ stats.distribution[grade] }}×</span
         >
       </p>
     </main>
   </template>
   ```

   One line in the template shows `noUncheckedIndexedAccess` at work:

   <!-- example -->
   ```vue
   <GradeBadge :grade="grades[index] ?? null" />
   ```

   `grades[index]` now has the type `Grade | null | undefined`, and `GradeBadge` does not accept
   `undefined`. The expression `?? null` turns "there is no entry" into "not assessed".

8. **Update `GradeBadge`.** Its prop changes from `number | null` to `Grade | null`, and it formats
   the text with `formatGrade`. The remove button and its emit go away, because there is nothing left to remove:

   **✎ `src/components/GradeBadge.vue`** — changed
   <!-- from: tutorial/steps/04-seed-and-types/src/components/GradeBadge.vue -->
   ```vue
   <script setup lang="ts">
   import { formatGrade } from '@/lib/grades'
   import type { Grade } from '@/types/domain'

   defineProps<{
     grade: Grade | null
   }>()
   </script>

   <template>
     <span class="badge">{{ formatGrade(grade) }}</span>
   </template>
   …
   <style scoped>
   .badge {
     display: inline-flex;
     min-width: 2rem;
     justify-content: center;
     border-radius: 0.5rem;
     padding: 0.25rem 0.5rem;
     background: #e2e8f0;
     font-variant-numeric: tabular-nums;
   }
   ```

### Polish

The list of trainees becomes a card with lines between the rows. `divide-y divide-slate-200` on the
`<ul>` draws a border *between* the children, so you do not need a special rule for the last row. The
classes `rounded-lg border border-slate-200 bg-white` give it the same card appearance as
`StatTile`. On each `<li>`, `flex items-center justify-between` places the name on the left and the
badge on the right. The matriculation number is secondary information, so it is shown small and light
with `ml-2 text-xs text-slate-400 tabular-nums`.

## What's still simplified

The data model is a first version. Several things are added once there is a reason for them.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| There is only one academy and no `academyId`. | Learning two new ideas at once would be one too many. | [Chapter 15](15-four-academies.md) |
| The subject names are part of the master data. | The app speaks only one language. | [Chapter 21](21-i18n.md) |
| The data is kept in plain arrays that we filter and sort by hand. | A generic collection class only pays off once we filter by academy. | [Chapter 15](15-four-academies.md) |
| The subject shown is fixed in the code. | Choosing one needs either state or routing. | [Chapter 05](05-subject-list.md), [Chapter 06](06-router-two-views.md) |
| The grade book lives in a local variable. | A shared store comes later. | [Chapter 10](10-grades-store-and-draft.md) |
| Grades can only be viewed, not entered. | Entering them requires a draft. | [Chapter 10](10-grades-store-and-draft.md) |

## Review

Before you continue, check that your code behaves as follows.

- [ ] The source of `App.vue` no longer contains a single grade.
- [ ] Ten names with grades appear on screen for a subject that is already assessed.
- [ ] Writing `const g: Grade = 6` anywhere causes an error in `npm run type-check`.
- [ ] `average([])` returns `null` and not `NaN`.
- [ ] `formatAverage(2.3333)` returns `'2,3'`.
- [ ] Neither `src/lib/` nor `src/data/` contains an import from `'vue'`.
- [ ] An import that starts with `@/` works in the browser **and** in `npm run type-check`.
- [ ] `average([1, 2, null])` returns `1.5`, not `1`.
- [ ] Calling `createGradeBook()` twice gives two independent objects.
- [ ] `src/types/` imports nothing from `'vue'` either.
- [ ] Given a `vue-tsc` error, you can say which line is the actual mismatch.

## Commit

The data now has a home of its own and the app still runs, so save this state.

```bash
git add -A && git commit -m "refactor: move domain model, seed and grade logic into their own modules"
```

## Further reading

- [Concepts: Domain model](../concepts/06-domain-model.md) covers the types, the sample data and why
  the domain logic does not depend on Vue.
- [Concepts: TypeScript](../concepts/03-typescript.md) covers unions, `satisfies`, type guards and
  `noUncheckedIndexedAccess`.
- `reference/src/lib/grades.ts` shows the finished version of the calculations. It contains a few
  functions that you will only add later, such as `parseGrade` in [chapter 11](11-grade-input.md) and
  `passRate` in [chapter 14](14-cohort-comparison-chart.md).

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/04-seed-and-types/`](../../steps/04-seed-and-types/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 04
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/04-seed-and-types
```

**9 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue ... ✎ changed
    StatTile.vue
  data/
    seed.ts ..........     ★ new
    students.ts ......     ★ new
    subjects.ts ......     ★ new
  lib/
    grades.ts ........     ★ new
  types/
    domain.ts ........     ★ new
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
tsconfig.app.json .... ✎ changed
tsconfig.json
tsconfig.node.json
vite.config.ts ....... ✎ changed
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details open><summary><code>src/components/GradeBadge.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-defineProps<{
-  grade: number | null
-}>()
+import { formatGrade } from '@/lib/grades'
+import type { Grade } from '@/types/domain'
 
-// A component never changes its parent's data. It announces what happened,
-// and the parent decides. `remove: []` means: an event without payload.
-const emit = defineEmits<{
-  remove: []
+defineProps<{
+  grade: Grade | null
 }>()
 </script>
 
 <template>
-  <span class="badge">
-    {{ grade === null ? '–' : grade }}
-    <button type="button" class="remove" aria-label="Remove" @click="emit('remove')">×</button>
-  </span>
+  <span class="badge">{{ formatGrade(grade) }}</span>
 </template>
 
 <!--
   `scoped` limits these rules to this component: Vue adds a unique attribute
   to the elements and to the selectors. From chapter 17 on, Tailwind classes
   replace this block - but you should have seen scoped CSS once.
 -->
 <style scoped>
 .badge {
   display: inline-flex;
   min-width: 2rem;
-  align-items: center;
   justify-content: center;
-  gap: 0.25rem;
   border-radius: 0.5rem;
   padding: 0.25rem 0.5rem;
   background: #e2e8f0;
   font-variant-numeric: tabular-nums;
-}
-
-.remove {
-  color: #64748b;
-}
-
-.remove:hover {
-  color: #dc2626;
 }
 </style>
```

</details>

<details><summary><code>src/data/seed.ts</code> — new</summary>

```ts
import type { Grade, GradeBook } from '@/types/domain'
import { STUDENTS } from './students'
import { SUBJECTS } from './subjects'

/** Alphabetical by last name. The prefilled grades below follow this order. */
export const students = [...STUDENTS].sort((a, b) => a.lastName.localeCompare(b.lastName, 'en'))

/** By semester. */
export const subjects = [...SUBJECTS].sort((a, b) => a.semester - b.semester)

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

<details><summary><code>src/data/students.ts</code> — new</summary>

```ts
import type { Student } from '@/types/domain'

/** Ten trainees of the Jedi Temple. More academies follow in chapter 15. */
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
  // 2400001, 2400002, ... - padStart pads with zeros on the left.
  matriculationNumber: `24${String(index + 1).padStart(5, '0')}`,
}))
```

</details>

<details><summary><code>src/data/subjects.ts</code> — new</summary>

```ts
import type { Subject } from '@/types/domain'

/**
 * Six subjects across four semesters.
 *
 * `satisfies` instead of `: readonly Subject[]`: the compiler checks the
 * structure against `Subject`, but keeps the narrow literal types.
 */
export const SUBJECTS = [
  { id: 'f01', name: 'Force Control', shortName: 'MK', semester: 1, ects: 6 },
  { id: 'f02', name: 'Lightsaber Forms I', shortName: 'LSF1', semester: 1, ects: 6 },
  { id: 'f03', name: 'Meditation and Mindfulness', shortName: 'MED', semester: 2, ects: 4 },
  { id: 'f04', name: 'History of the Order', shortName: 'GDO', semester: 2, ects: 4 },
  { id: 'f05', name: 'Galactic Diplomacy', shortName: 'DIP', semester: 3, ects: 5 },
  { id: 'f06', name: 'Mind Influence', shortName: 'GED', semester: 4, ects: 5 },
] as const satisfies readonly Subject[]
```

</details>

<details><summary><code>src/lib/grades.ts</code> — new</summary>

```ts
import { GRADES, type Grade } from '@/types/domain'

/** Distribution: how often each grade occurs. */
export type GradeDistribution = Record<Grade, number>

/**
 * Type guard from `unknown` to `Grade`.
 *
 * After `if (isGrade(x))`, TypeScript treats `x` as a `Grade` - the only clean
 * way to get from runtime data (form input, localStorage, an HTTP response)
 * into a narrow type.
 */
export function isGrade(value: unknown): value is Grade {
  return typeof value === 'number' && GRADES.includes(value as Grade)
}

/** Display of a possibly missing grade. */
export function formatGrade(grade: Grade | null): string {
  return grade === null ? '–' : String(grade)
}

/** German grade notation with one decimal place: 2.3333 -> "2,3". */
export function formatAverage(value: number | null): string {
  return value === null ? '–' : value.toFixed(1).replace('.', ',')
}

/**
 * Average across all *assigned* grades. `null` entries don't count (they are
 * not 0, they simply don't exist).
 * Returns `null` when there is nothing to average - never NaN to the outside.
 */
export function average(grades: readonly (Grade | null)[]): number | null {
  const given = grades.filter((grade): grade is Grade => grade !== null)
  if (given.length === 0) return null

  const sum = given.reduce((total, grade) => total + grade, 0)
  return sum / given.length
}

/** Counts per grade. Grades with no occurrence are in there with 0, not missing. */
export function distribution(grades: readonly (Grade | null)[]): GradeDistribution {
  const result = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } satisfies GradeDistribution

  for (const grade of grades) {
    if (grade !== null) result[grade] += 1
  }
  return result
}

/** Number of grades actually assigned. */
export function gradedCount(grades: readonly (Grade | null)[]): number {
  return grades.reduce<number>((count, grade) => (grade === null ? count : count + 1), 0)
}
```

</details>

<details><summary><code>src/types/domain.ts</code> — new</summary>

```ts
/**
 * The application's domain model.
 *
 * Deliberately free of Vue: only types here, no reactivity. That keeps the
 * domain testable without a framework - and you could swap in a real backend
 * later without touching the views.
 */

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

export interface Student extends Identifiable {
  readonly firstName: string
  readonly lastName: string
  readonly matriculationNumber: string
}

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
```

</details>

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed, ref } from 'vue'
-import GradeBadge from './components/GradeBadge.vue'
-import StatTile from './components/StatTile.vue'
-
-// Every entry gets a stable identity - the prerequisite for removing one.
-type Entry = { id: number; grade: number }
-
-// A module-level counter. Real IDs come from the seed in chapter 04.
-let nextId = 1
-const entries = ref<Entry[]>([
-  { id: nextId++, grade: 1 },
-  { id: nextId++, grade: 3 },
-  { id: nextId++, grade: 2 },
-  { id: nextId++, grade: 5 },
-  { id: nextId++, grade: 2 },
-])
-
-const grades = computed(() => entries.value.map((entry) => entry.grade))
-
-const average = computed(() => {
-  if (grades.value.length === 0) return null
-  const sum = grades.value.reduce((a, b) => a + b, 0)
-  return sum / grades.value.length
-})
-
-const distribution = computed(() => {
-  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
-  // `?? 0`: a 9 has no slot yet. Without it, 9 would become NaN.
-  for (const grade of grades.value) counts[grade] = (counts[grade] ?? 0) + 1
-  return counts
-})
+import { createGradeBook, students, subjects } from '@/data/seed'
+import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
+import { GRADES } from '@/types/domain'
+import GradeBadge from '@/components/GradeBadge.vue'
+import StatTile from '@/components/StatTile.vue'
 
-/** The grade that occurs most often - the first one wins a tie. */
-const mostCommon = computed(() => {
-  let best: number | null = null
-  for (const [grade, count] of Object.entries(distribution.value)) {
-    if (count > 0 && (best === null || count > distribution.value[best])) best = Number(grade)
-  }
-  return best
-})
+// Hardcoded for one more chapter: chapter 05 lets you pick a subject.
+const subjectId = 'f01'
 
-const input = ref('')
+const book = ref(createGradeBook())
+const subject = subjects.find((entry) => entry.id === subjectId)
 
-function addGrade() {
-  const value = Number(input.value)
-  // Deliberately unvalidated - chapter 11 turns this into something solid.
-  entries.value.push({ id: nextId++, grade: value })
-  input.value = ''
-}
+/** One grade per trainee, in roster order. */
+const grades = computed(() =>
+  students.map((student) => book.value[subjectId]?.[student.id] ?? null),
+)
 
-function removeGrade(id: number) {
-  entries.value = entries.value.filter((entry) => entry.id !== id)
-}
+const stats = computed(() => ({
+  graded: gradedCount(grades.value),
+  average: average(grades.value),
+  distribution: distribution(grades.value),
+}))
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
-    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
-
-    <div class="grid gap-4 sm:grid-cols-3">
-      <StatTile label="Grades" :value="String(grades.length)" />
-      <StatTile label="Average" :value="average === null ? '–' : average.toFixed(1)" />
-      <StatTile
-        label="Most common"
-        :value="mostCommon === null ? '–' : String(mostCommon)"
-        hint="the first one wins a tie"
-      />
+    <div>
+      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
+      <p v-if="subject" class="mt-1 text-slate-500">
+        {{ subject.name }} · {{ subject.shortName }} · semester {{ subject.semester }}
+      </p>
     </div>
 
-    <!-- A real <form> with @submit.prevent: only then does Enter in the field work. -->
-    <form class="flex items-center gap-2" @submit.prevent="addGrade">
-      <input
-        v-model="input"
-        type="number"
-        min="1"
-        max="5"
-        aria-label="New grade"
-        class="w-20 rounded border border-slate-300 px-2 py-1"
-      />
-      <button type="submit" class="rounded bg-slate-800 px-4 py-1.5 text-white hover:bg-slate-700">
-        Add
-      </button>
-    </form>
+    <div class="grid gap-4 sm:grid-cols-2">
+      <StatTile label="Assessed" :value="`${stats.graded} / ${students.length}`" />
+      <StatTile label="Average" :value="formatAverage(stats.average)" />
+    </div>
 
-    <ul class="flex flex-wrap gap-2">
-      <!-- The key is the ID, not the index: removing from the middle stays correct. -->
-      <li v-for="entry in entries" :key="entry.id">
-        <GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />
+    <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
+      <li
+        v-for="(student, index) in students"
+        :key="student.id"
+        class="flex items-center justify-between px-4 py-2"
+      >
+        <span>
+          {{ student.lastName }}, {{ student.firstName }}
+          <span class="ml-2 text-xs text-slate-400 tabular-nums">
+            {{ student.matriculationNumber }}
+          </span>
+        </span>
+        <GradeBadge :grade="grades[index] ?? null" />
       </li>
     </ul>
 
-    <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
-      {{ grade }}: {{ count }}×
+    <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
+      <span v-for="grade in GRADES" :key="grade"
+        >{{ grade }}: {{ stats.distribution[grade] }}×</span
+      >
     </p>
   </main>
 </template>
```

</details>

<details open><summary><code>tsconfig.app.json</code> — changed</summary>

```diff
 {
   "extends": "@vue/tsconfig/tsconfig.dom.json",
   "compilerOptions": {
     "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
     "types": ["vite/client"],
     "allowArbitraryExtensions": true,
 
     /* Linting */
     "noUnusedLocals": true,
     "noUnusedParameters": true,
     "erasableSyntaxOnly": true,
-    "noFallthroughCasesInSwitch": true
+    "noFallthroughCasesInSwitch": true,
+    // `list[i]` and `record[key]` may be undefined - make the compiler say so.
+    "noUncheckedIndexedAccess": true,
+
+    /* The @/ alias - the same mapping as resolve.alias in vite.config.ts */
+    "paths": {
+      "@/*": ["./src/*"]
+    }
   },
   "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"]
 }
```

</details>

<details open><summary><code>vite.config.ts</code> — changed</summary>

```diff
+import { fileURLToPath, URL } from 'node:url'
+
 import tailwindcss from '@tailwindcss/vite'
 import vue from '@vitejs/plugin-vue'
 import { defineConfig } from 'vite'
 import vueDevTools from 'vite-plugin-vue-devtools'
 
 // https://vite.dev/config/
 export default defineConfig({
   plugins: [vue(), vueDevTools(), tailwindcss()],
+  resolve: {
+    alias: {
+      // `@/types/domain` instead of `../../types/domain`. tsconfig.app.json
+      // needs the same mapping under `paths` - Vite resolves the imports,
+      // TypeScript checks them, and each one only reads its own config.
+      '@': fileURLToPath(new URL('./src', import.meta.url)),
+    },
+  },
   server: {
     // Inside the container Vite has to listen on every interface. The default
     // 'localhost' binds to the loopback interface *of the container* only - the
     // dev server would be unreachable from your machine, port forwarding or not.
     host: '0.0.0.0',
     port: 5173,
     // Without strictPort Vite silently falls back to 5174 when 5173 is taken.
     // The dev container's port forwarding then points at nothing.
     strictPort: true,
     watch: {
       // No inotify events arrive through a bind mount from the host into the
       // container (Podman/Docker on macOS and Windows). Without polling Vite
       // NEVER notices a change: no hot reload, and even a hard reload keeps
       // serving the old version from its module graph.
       // Costs a little CPU - in return, save-and-see works.
       usePolling: true,
       interval: 300,
     },
   },
   preview: {
     host: '0.0.0.0',
     port: 4173,
     strictPort: true,
   },
 })
```

</details>

<!-- listing:end -->
