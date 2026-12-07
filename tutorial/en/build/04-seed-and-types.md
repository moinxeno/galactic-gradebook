# Chapter 04 — Getting the data out of the view

> **Time:** about 1.5–2.5 h
> **Concepts:** [TypeScript](../concepts/03-typescript.md),
> [Domain model](../concepts/06-domain-model.md)

## Where you stand

You can display, add, and remove grades. They're attached to nothing: no subject, no person, no
type that would forbid a 9.

## What's new

A data model in `src/types/`, master data in `src/data/`, calculation functions in `src/lib/` —
and **one** academy: the Jedi Temple, with ten trainees and six subjects.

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

1. **The `@/` alias.** From now on files import each other across folders, and
   `../../types/domain` gets old fast. Two places, because two tools read them:

   - `vite.config.ts` — Vite resolves the imports when it serves and bundles:

     ```ts
     import { fileURLToPath, URL } from 'node:url'
     // …
     resolve: {
       alias: {
         '@': fileURLToPath(new URL('./src', import.meta.url)),
       },
     },
     ```

   - `tsconfig.app.json` — TypeScript checks the imports and has no idea what Vite does:

     ```jsonc
     "paths": {
       "@/*": ["./src/*"]
     }
     ```

   Forget one and you get the classic split: the app runs but `type-check` fails, or the other
   way round. While you're in `tsconfig.app.json`, add `"noUncheckedIndexedAccess": true` too:
   from now on `list[i]` and `record[key]` are typed as *possibly `undefined`* — which they
   are. [TypeScript](../concepts/03-typescript.md) explains the flag.

2. **`src/types/domain.ts`** — the core. Still **without** an academy:

   ```ts
   export type Grade = 1 | 2 | 3 | 4 | 5

   /** The same values at runtime - for loops and charts. */
   export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]

   export interface Identifiable {
     readonly id: string
   }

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

   From here on, `const g: Grade = 7` is a compile error. That's the real payoff of this
   chapter — not the data, but the fact that invalid values can no longer come into existence
   at all.

   On `null` instead of `undefined` or `0`: `undefined` would be indistinguishable from "key
   missing", and `0` invites accidental arithmetic.
   [Domain model](../concepts/06-domain-model.md) makes the case in full.

3. **`src/data/students.ts`** — ten trainees. Take the names from the listing below; this
   isn't about inventing them yourself. The matriculation number is generated:

   ```ts
   const ROSTER = [
     { id: 's01', firstName: 'Ahsoka', lastName: 'Tano' },
     // … nine more
   ] as const satisfies readonly { id: string; firstName: string; lastName: string }[]

   export const STUDENTS = ROSTER.map<Student>((person, index) => ({
     ...person,
     // 2400001, 2400002, ... - padStart pads with zeros on the left.
     matriculationNumber: `24${String(index + 1).padStart(5, '0')}`,
   }))
   ```

   `satisfies` instead of `:` — the compiler checks the structure but keeps the narrow literal
   types. Why that's a difference is covered in [TypeScript](../concepts/03-typescript.md).

4. **`src/data/subjects.ts`** — six subjects across four semesters, with `name`, `shortName`,
   `semester`, `ects`. Same `as const satisfies` pattern.

5. **`src/data/seed.ts`** — the entry point for everything data-shaped:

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

6. **`src/lib/grades.ts`** — the domain logic, **with no Vue import at all**. These are exactly
   the functions you'll need until the end:

   | Function | Returns |
   | --- | --- |
   | `isGrade(value: unknown): value is Grade` | type guard from runtime data into the narrow type |
   | `average(grades: readonly (Grade \| null)[])` | `number \| null` — `null` entries don't count |
   | `distribution(grades)` | `Record<Grade, number>`, grades with zero occurrences still show `0` |
   | `gradedCount(grades)` | how many are actually assigned |
   | `formatGrade(grade)` | `'–'` for `null` |
   | `formatAverage(value)` | `'2,3'` — one decimal place, German comma |

   Why Vue has no business here is explained in
   [Domain model](../concepts/06-domain-model.md#why-vue-has-no-business-here). Short version:
   what's pure can be tested without a framework — that pays off in
   [chapter 19](19-tests-vitest.md).

7. **Rework `App.vue`.** The hardcoded array goes — and with it the add/remove UI from
   [chapter 03](03-raw-input.md). It's served its purpose: from here on a grade belongs to a
   person, and entry happens row by row ([chapter 10](10-grades-store-and-draft.md)). Instead:
   pick one fixed subject (`const subjectId = 'f01'`), pull its grade row from
   `createGradeBook()`, and list the trainees against it — name on the left, `GradeBadge` on
   the right. The metrics now come from `average`, `distribution`, and `gradedCount`.

   One line shows `noUncheckedIndexedAccess` at work:

   ```vue
   <GradeBadge :grade="grades[index] ?? null" />
   ```

   `grades[index]` is `Grade | null | undefined` now, and `GradeBadge` doesn't accept
   `undefined`. The `?? null` turns "no entry" into "not assessed".

8. **Bring `GradeBadge` along:** `number | null` becomes `Grade | null`, the text comes from
   `formatGrade`, and the remove button and its emit go — nothing to remove any more.

### Polish

The trainee list becomes a card with lines between the rows:

- `divide-y divide-slate-200` on the `<ul>` — a border *between* children, not around each.
  No "last row has no border" special case.
- `rounded-lg border border-slate-200 bg-white` — the same card look as `StatTile`
- `flex items-center justify-between` on each `<li>`: name left, badge right
- the matriculation number small and light: `ml-2 text-xs text-slate-400 tabular-nums`

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Only one academy, no `academyId` | two new concepts at once is one too many | [Chapter 15](15-four-academies.md) |
| `subject.name` lives in the master data | there's only one language | [Chapter 21](21-i18n.md) |
| Plain arrays with `.filter()` / `.sort()` | a generic `Collection<T>` only pays off once you filter by academy | [Chapter 15](15-four-academies.md) |
| The subject is hardcoded | picking one needs either state or routing | [Chapter 05](05-subject-list.md), [Chapter 06](06-router-two-views.md) |
| The grade book only lives in a local variable | a store comes later | [Chapter 10](10-grades-store-and-draft.md) |
| Input doesn't write into the matrix yet | that needs the draft | [Chapter 10](10-grades-store-and-draft.md) |

## Review

- [ ] `App.vue` contains **no** grade number in its source anymore
- [ ] Ten names with grades are on screen, two subjects are prefilled
- [ ] `const g: Grade = 6` anywhere is an error in `npm run type-check`
- [ ] `average([])` returns `null`, not `NaN`
- [ ] `formatAverage(2.3333)` returns `'2,3'`
- [ ] There's **no** `import … from 'vue'` in `src/lib/` or `src/data/`
- [ ] An import with `@/` works in the browser **and** in `npm run type-check`

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "refactor: move domain model, seed and grade logic into their own modules"
```

## Further reading

- [Concepts: Domain model](../concepts/06-domain-model.md) — types, fixtures, Vue-free domain logic
- [Concepts: TypeScript](../concepts/03-typescript.md) — unions, `satisfies`, type guards, `noUncheckedIndexedAccess`
- `reference/src/lib/grades.ts` — your final version; only `gradeLabel` and `passRate` are
  still missing, and you won't need them until [chapter 14](14-cohort-comparison-chart.md)

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/04-seed-and-types/`](../../../steps/04-seed-and-types/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/04-seed-and-types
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
    GradeBadge.vue  ✎ changed
    StatTile.vue
  data/
    seed.ts  ★ new
    students.ts  ★ new
    subjects.ts  ★ new
  lib/
    grades.ts  ★ new
  types/
    domain.ts  ★ new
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
tsconfig.app.json  ✎ changed
tsconfig.json
tsconfig.node.json
vite.config.ts  ✎ changed
```

<details><summary><code>src/components/GradeBadge.vue</code> — changed</summary>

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

<!--
  `scoped` limits these rules to this component: Vue adds a unique attribute
  to the elements and to the selectors. From chapter 17 on, Tailwind classes
  replace this block - but you should have seen scoped CSS once.
-->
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

<details><summary><code>src/App.vue</code> — changed</summary>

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

</details>

<details><summary><code>tsconfig.app.json</code> — changed</summary>

```json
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
    "noFallthroughCasesInSwitch": true,
    // `list[i]` and `record[key]` may be undefined - make the compiler say so.
    "noUncheckedIndexedAccess": true,

    /* The @/ alias - the same mapping as resolve.alias in vite.config.ts */
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"]
}
```

</details>

<details><summary><code>vite.config.ts</code> — changed</summary>

```ts
import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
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
