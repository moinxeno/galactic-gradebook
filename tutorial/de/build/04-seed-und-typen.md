# Kapitel 04 — Die Daten raus aus der View

> **Zeit:** ca. 1,5–2,5 h
> **Konzepte:** [TypeScript](../konzepte/03-typescript.md),
> [Domänenmodell](../konzepte/06-domaenenmodell.md)

## Wo du stehst

Du kannst Noten anzeigen, hinzufügen und entfernen. Sie hängen an nichts: kein Fach, keine
Person, kein Typ, der eine 9 verbieten würde.

## Was dazukommt

Ein Datenmodell in `src/types/`, Stammdaten in `src/data/`, Rechenfunktionen in `src/lib/` —
und **eine** Akademie: der Jedi-Tempel, mit zehn Lernenden und sechs Fächern.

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

## Der Weg

1. **Der Alias `@/`.** Ab jetzt importieren sich Dateien quer über Ordner, und
   `../../types/domain` nervt schnell. Zwei Stellen, weil zwei Werkzeuge sie lesen:

   - `vite.config.ts` — Vite löst die Imports auf, wenn es ausliefert und bündelt:

     ```ts
     import { fileURLToPath, URL } from 'node:url'
     // …
     resolve: {
       alias: {
         '@': fileURLToPath(new URL('./src', import.meta.url)),
       },
     },
     ```

   - `tsconfig.app.json` — TypeScript prüft die Imports und weiß nichts davon, was Vite tut:

     ```jsonc
     "paths": {
       "@/*": ["./src/*"]
     }
     ```

   Vergisst du eine Stelle, bekommst du den klassischen Riss: Die App läuft, aber `type-check`
   scheitert, oder umgekehrt. Wenn du schon in `tsconfig.app.json` bist, ergänze auch
   `"noUncheckedIndexedAccess": true`: Ab jetzt sind `list[i]` und `record[key]` als
   *möglicherweise `undefined`* typisiert — und das sind sie auch.
   [TypeScript](../konzepte/03-typescript.md) erklärt das Flag.

2. **`src/types/domain.ts`** — der Kern. Noch **ohne** Akademie:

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

   Ab hier ist `const g: Grade = 7` ein Compilerfehler. Das ist der eigentliche Gewinn dieses
   Kapitels — nicht die Daten, sondern dass ungültige Werte gar nicht mehr entstehen können.

   Zu `null` statt `undefined` oder `0`: `undefined` wäre nicht von „Schlüssel fehlt" zu
   unterscheiden, und `0` lädt zum versehentlichen Rechnen ein.
   [Domänenmodell](../konzepte/06-domaenenmodell.md) begründet das ausführlich.

3. **`src/data/students.ts`** — zehn Lernende. Nimm die Namen aus dem Listing unten; es geht
   nicht darum, sie selbst zu erfinden. Die Matrikelnummer wird erzeugt:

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

   `satisfies` statt `:` — der Compiler prüft die Struktur, behält aber die engen Literaltypen.
   Warum das einen Unterschied macht, steht in [TypeScript](../konzepte/03-typescript.md).

4. **`src/data/subjects.ts`** — sechs Fächer über vier Semester, mit `name`, `shortName`,
   `semester`, `ects`. Dasselbe Muster `as const satisfies`.

5. **`src/data/seed.ts`** — der Einstieg für alles, was Daten sind:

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

6. **`src/lib/grades.ts`** — die Fachlogik, **ganz ohne Vue-Import**. Das sind genau die
   Funktionen, die du bis zum Ende brauchst:

   | Funktion | Liefert |
   | --- | --- |
   | `isGrade(value: unknown): value is Grade` | Type Guard von Laufzeitdaten in den engen Typ |
   | `average(grades: readonly (Grade \| null)[])` | `number \| null` — `null`-Einträge zählen nicht |
   | `distribution(grades)` | `Record<Grade, number>`, Noten ohne Vorkommen stehen trotzdem mit `0` da |
   | `gradedCount(grades)` | wie viele tatsächlich vergeben sind |
   | `formatGrade(grade)` | `'–'` für `null` |
   | `formatAverage(value)` | `'2,3'` — eine Nachkommastelle, deutsches Komma |

   Warum Vue hier nichts zu suchen hat, erklärt
   [Domänenmodell](../konzepte/06-domaenenmodell.md#warum-vue-hier-nichts-zu-suchen-hat). Kurzfassung:
   Was rein ist, lässt sich ohne Framework testen — das zahlt sich in
   [Kapitel 19](19-tests-vitest.md) aus.

7. **`App.vue` umbauen.** Das hartcodierte Array fliegt raus — und mit ihm die Oberfläche zum
   Hinzufügen und Entfernen aus [Kapitel 03](03-eingabe-roh.md). Sie hat ihren Zweck erfüllt: Ab
   hier gehört eine Note einer Person, und eingetragen wird Zeile für Zeile
   ([Kapitel 10](10-grades-store-und-draft.md)). Stattdessen: ein festes Fach wählen
   (`const subjectId = 'f01'`), seine Notenzeile aus `createGradeBook()` holen und die Lernenden
   daneben auflisten — Name links, `GradeBadge` rechts. Die Kennzahlen kommen jetzt aus
   `average`, `distribution` und `gradedCount`.

   Eine Zeile zeigt `noUncheckedIndexedAccess` bei der Arbeit:

   ```vue
   <GradeBadge :grade="grades[index] ?? null" />
   ```

   `grades[index]` ist jetzt `Grade | null | undefined`, und `GradeBadge` nimmt kein
   `undefined`. Das `?? null` macht aus „kein Eintrag" ein „nicht bewertet".

8. **`GradeBadge` mitziehen:** Aus `number | null` wird `Grade | null`, der Text kommt aus
   `formatGrade`, und der Entfernen-Button samt Emit fliegt raus — es gibt nichts mehr zu
   entfernen.

### Feinschliff

Die Liste der Lernenden wird eine Karte mit Linien zwischen den Zeilen:

- `divide-y divide-slate-200` an der `<ul>` — ein Rahmen *zwischen* den Kindern, nicht um
  jedes. Kein Sonderfall „letzte Zeile ohne Rahmen".
- `rounded-lg border border-slate-200 bg-white` — derselbe Kartenlook wie bei `StatTile`
- `flex items-center justify-between` an jedem `<li>`: Name links, Badge rechts
- die Matrikelnummer klein und hell: `ml-2 text-xs text-slate-400 tabular-nums`

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Nur eine Akademie, kein `academyId` | zwei neue Konzepte auf einmal sind eins zu viel | [Kapitel 15](15-vier-akademien.md) |
| `subject.name` steht in den Stammdaten | es gibt nur eine Sprache | [Kapitel 21](21-i18n.md) |
| Einfache Arrays mit `.filter()` / `.sort()` | eine generische `Collection<T>` lohnt erst, wenn nach Akademie gefiltert wird | [Kapitel 15](15-vier-akademien.md) |
| Das Fach ist hartcodiert | eine Auswahl braucht entweder State oder Routing | [Kapitel 05](05-fachliste.md), [Kapitel 06](06-router-zwei-views.md) |
| Die Notenmatrix lebt nur in einer lokalen Variable | ein Store kommt später | [Kapitel 10](10-grades-store-und-draft.md) |
| Eingaben schreiben noch nicht in die Matrix | dafür braucht es den Draft | [Kapitel 10](10-grades-store-und-draft.md) |

## Review

- [ ] `App.vue` enthält im Quelltext **keine** Notenzahl mehr
- [ ] Zehn Namen mit Noten stehen auf dem Bildschirm, zwei Fächer sind vorbefüllt
- [ ] `const g: Grade = 6` ist irgendwo im Code ein Fehler in `npm run type-check`
- [ ] `average([])` liefert `null`, nicht `NaN`
- [ ] `formatAverage(2.3333)` liefert `'2,3'`
- [ ] In `src/lib/` und `src/data/` gibt es **kein** `import … from 'vue'`
- [ ] Ein Import mit `@/` funktioniert im Browser **und** in `npm run type-check`

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "refactor: Domänenmodell, Seed und Notenlogik in eigene Module"
```

## Zum Nachlesen

- [Konzepte: Domänenmodell](../konzepte/06-domaenenmodell.md) — Typen, Fixtures, Vue-freie Fachlogik
- [Konzepte: TypeScript](../konzepte/03-typescript.md) — Unions, `satisfies`, Type Guards, `noUncheckedIndexedAccess`
- `reference/src/lib/grades.ts` — deine Endfassung; es fehlen nur noch `gradeLabel` und
  `passRate`, und die brauchst du erst in [Kapitel 14](14-klassenspiegel-chart.md)

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/04-seed-and-types/`](../../../steps/04-seed-and-types/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/04-seed-and-types
```

**9 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue  ✎ geändert
    StatTile.vue
  data/
    seed.ts  ★ neu
    students.ts  ★ neu
    subjects.ts  ★ neu
  lib/
    grades.ts  ★ neu
  types/
    domain.ts  ★ neu
  App.vue  ✎ geändert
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
tsconfig.app.json  ✎ geändert
tsconfig.json
tsconfig.node.json
vite.config.ts  ✎ geändert
```

<details><summary><code>src/components/GradeBadge.vue</code> — geändert</summary>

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

<details><summary><code>src/data/seed.ts</code> — neu</summary>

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

<details><summary><code>src/data/students.ts</code> — neu</summary>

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

<details><summary><code>src/data/subjects.ts</code> — neu</summary>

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

<details><summary><code>src/lib/grades.ts</code> — neu</summary>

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

<details><summary><code>src/types/domain.ts</code> — neu</summary>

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

<details><summary><code>src/App.vue</code> — geändert</summary>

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

<details><summary><code>tsconfig.app.json</code> — geändert</summary>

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

<details><summary><code>vite.config.ts</code> — geändert</summary>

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
