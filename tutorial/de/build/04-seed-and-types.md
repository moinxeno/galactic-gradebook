# Kapitel 04 — Die Daten raus aus der View

> **Zeit:** ca. 1,5–2,5 h
> **Konzepte:** [TypeScript](../concepts/03-typescript.md),
> [Domänenmodell](../concepts/06-domain-model.md)

## Wo du stehst

Du kannst Noten anzeigen, hinzufügen und entfernen. Diese Noten gehören allerdings zu nichts. Es gibt
kein Fach, keine Person und keinen Typ, der eine 9 verbieten würde.

## Was dazukommt

Du gibst der Anwendung ein Datenmodell. Die Typen kommen nach `src/types/`, die Stammdaten nach
`src/data/` und die Berechnungen nach `src/lib/`. Vorerst gibt es **eine** Akademie, den Jedi-Tempel,
mit zehn Lernenden und sechs Fächern. Daten und Logik von der View zu trennen, macht den Rest des
Tutorials erst möglich, weil viele Views dieselben Daten brauchen werden.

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

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 04` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 04 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Richte den Alias `@/` ein.** Ab jetzt importieren sich Dateien quer über Ordner, und Pfade wie
   `../../types/domain` werden schnell unlesbar. Der Alias `@/` steht für den Ordner `src`. Du musst ihn
   an zwei Stellen deklarieren, weil zwei verschiedene Werkzeuge deine Imports lesen. Die erste ist
   `vite.config.ts`, denn Vite löst die Imports auf, wenn es deinen Code ausliefert und bündelt:

   Ergänze den Import und den Alias:

   **✎ `vite.config.ts`** — geändert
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

   Die zweite ist `tsconfig.app.json`, denn TypeScript prüft die Imports und weiß nichts von den
   Einstellungen von Vite:

   Ergänze den Eintrag `paths` (innerhalb von `compilerOptions`):

   **✎ `tsconfig.app.json`** — geändert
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

   Vergisst du eine der beiden Stellen, entsteht ein verwirrender Widerspruch: Die App läuft, aber
   `type-check` schlägt fehl, oder umgekehrt. Der Block oben enthält außerdem eine zweite Option, `"noUncheckedIndexedAccess": true`. Mit dieser Option behandelt TypeScript `list[i]` und `record[key]`
   als *möglicherweise `undefined`*, was der Wahrheit entspricht, und zwingt dich, diesen Fall zu
   behandeln. Die Seite [TypeScript](../concepts/03-typescript.md) erklärt die Option.

2. **Beschreibe die Daten in `src/types/domain.ts`.** Diese Typen sind der Kern der Anwendung. Eine
   Akademie enthalten sie noch **nicht**:

   **★ `src/types/domain.ts`** — neue Datei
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

   Ab jetzt ist `const g: Grade = 7` ein Compilerfehler. Das ist der eigentliche Gewinn dieses Kapitels:
   nicht die Daten selbst, sondern dass ungültige Werte nicht mehr entstehen können, ohne dass der
   Compiler sich meldet.

   **Probier's aus:** Schreibe die Zeile `const g: Grade = 7` in das Script von `App.vue` (und importiere
   `Grade`) und führe `npm run type-check` aus. Lies den Fehler und entferne die Zeile wieder.



   Vielleicht fragst du dich, warum eine fehlende Bewertung `null` ist und nicht `undefined` oder `0`.
   `undefined` ließe sich nicht von einem Schlüssel unterscheiden, den es gar nicht gibt, und `0` lädt
   dazu ein, den Wert versehentlich mitzurechnen. Die Seite
   [Domänenmodell](../concepts/06-domain-model.md) begründet diese Wahl ausführlich.

3. **Lege zehn Lernende in `src/data/students.ts` an.** Nimm diese Namen, denn sie selbst zu erfinden würde dir nichts beibringen. Die Matrikelnummer wird aus der Position in der
   Liste erzeugt:

   **★ `src/data/students.ts`** — neue Datei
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

   Wir schreiben `as const satisfies …`, statt mit `:` einen Typ anzugeben. Der Compiler prüft weiterhin,
   ob jeder Eintrag die richtige Form hat, merkt sich aber zusätzlich die genauen Literalwerte. Warum
   dieser Unterschied zählt, erklärt die Seite [TypeScript](../concepts/03-typescript.md).

4. **Lege sechs Fächer in `src/data/subjects.ts` an.** Jedes Fach hat einen `name`, ein `shortName`, ein
   `semester` und seine `ects`-Punkte, verteilt auf vier Semester. Verwende dasselbe Muster `as const satisfies`:

   **★ `src/data/subjects.ts`** — neue Datei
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

5. **Lege `src/data/seed.ts` an.** Diese Datei ist der einzige Einstieg für alles, was Daten sind. Andere
   Teile der App importieren von hier und müssen nicht wissen, wie die Daten dahinter organisiert sind:

   **★ `src/data/seed.ts`** — neue Datei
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

   Achte auf `createGradeBook`. Es ist eine Funktion und keine Konstante, damit jeder Aufrufer ein eigenes,
   frisches Objekt bekommt. Wäre es eine Konstante, könnten später ein Store und ein Test dasselbe Objekt
   verändern, ohne dass es jemand bemerkt.

6. **Sammle die Berechnungen in `src/lib/grades.ts`.** Diese Datei enthält die Regeln der Anwendung und
   importiert **nichts aus Vue**. Diese Funktionen brauchst du vorerst; ein paar weitere folgen in
   späteren Kapiteln:

   | Funktion | Liefert |
   | --- | --- |
   | `isGrade(value: unknown): value is Grade` | Einen Type Guard, der aus ungeprüften Daten den engen Typ `Grade` macht. |
   | `average(grades: readonly (Grade \| null)[])` | `number \| null`. Einträge mit `null` zählen nicht mit. |
   | `distribution(grades)` | Ein `Record<Grade, number>`, in dem Noten ohne Vorkommen trotzdem mit `0` stehen. |
   | `gradedCount(grades)` | Die Anzahl der tatsächlich vergebenen Noten. |
   | `formatGrade(grade)` | Die Note als Text, oder `'–'` für `null`. |
   | `formatAverage(value)` | Einen Text wie `'2,3'`, mit einer Nachkommastelle und deutschem Dezimalkomma. |

   Schreibe die Datei so:

   **★ `src/lib/grades.ts`** — neue Datei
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

   Dass Vue aus dieser Datei herausgehalten wird, ist Absicht. Reine Funktionen lassen sich ohne jedes
   Framework testen, was sich in [Kapitel 19](19-tests-vitest.md) auszahlt. Die Begründung steht unter
   [Domänenmodell](../concepts/06-domain-model.md#warum-vue-hier-nichts-zu-suchen-hat).

7. **Baue `App.vue` um.** Das fest eingetragene Array verschwindet und mit ihm die Oberfläche zum
   Hinzufügen und Entfernen aus [Kapitel 03](03-raw-input.md). Sie hat ihren Zweck erfüllt, denn ab jetzt
   gehört jede Note zu einer Person, und eingetragen werden Noten Zeile für Zeile in
   [Kapitel 10](10-grades-store-and-draft.md). Wähle vorerst ein festes Fach
   (`const subjectId = 'f01'`), hole seine Noten aus `createGradeBook()` und liste die Lernenden mit ihren
   Noten auf, links der Name und rechts das `GradeBadge`. Die Kennzahlen kommen nun aus `average`, `distribution` und `gradedCount`. Ersetze die ganze Datei durch diese:

   **✎ `src/App.vue`** — geändert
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

   Eine Zeile im Template zeigt `noUncheckedIndexedAccess` bei der Arbeit:

   <!-- example -->
   ```vue
   <GradeBadge :grade="grades[index] ?? null" />
   ```

   `grades[index]` hat jetzt den Typ `Grade | null | undefined`, und `GradeBadge` nimmt kein `undefined`
   an. Der Ausdruck `?? null` macht aus „es gibt keinen Eintrag" ein „nicht bewertet".

8. **Passe `GradeBadge` an.** Sein Prop ändert sich von `number | null` zu `Grade | null`, und den Text
   formatiert es mit `formatGrade`. Der Button zum Entfernen und sein Emit fallen weg, weil es nichts mehr zu entfernen gibt:

   **✎ `src/components/GradeBadge.vue`** — geändert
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

### Feinschliff

Die Liste der Lernenden wird zu einer Karte mit Linien zwischen den Zeilen. `divide-y divide-slate-200`
an der `<ul>` zeichnet einen Rahmen *zwischen* den Kindelementen, sodass du keine Sonderregel für die
letzte Zeile brauchst. Die Klassen `rounded-lg border border-slate-200 bg-white` geben ihr dasselbe
Kartenaussehen wie `StatTile`. An jedem `<li>` stellt `flex items-center justify-between` den Namen nach
links und das Badge nach rechts. Die Matrikelnummer ist Nebeninformation und erscheint deshalb klein und
hell mit `ml-2 text-xs text-slate-400 tabular-nums`.

## Was noch vereinfacht ist

Das Datenmodell ist eine erste Fassung. Manches kommt erst dazu, wenn es einen Grund dafür gibt.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Es gibt nur eine Akademie und keine `academyId`. | Zwei neue Ideen gleichzeitig wären eine zu viel. | [Kapitel 15](15-four-academies.md) |
| Die Fachnamen stehen in den Stammdaten. | Die App spricht nur eine Sprache. | [Kapitel 21](21-i18n.md) |
| Die Daten liegen in einfachen Arrays, die wir von Hand filtern und sortieren. | Eine generische Sammlungsklasse lohnt erst, wenn wir nach Akademie filtern. | [Kapitel 15](15-four-academies.md) |
| Das angezeigte Fach steht fest im Code. | Eine Auswahl braucht entweder State oder Routing. | [Kapitel 05](05-subject-list.md), [Kapitel 06](06-router-two-views.md) |
| Die Notenmatrix lebt in einer lokalen Variable. | Ein gemeinsamer Store kommt später. | [Kapitel 10](10-grades-store-and-draft.md) |
| Noten lassen sich nur ansehen, nicht eintragen. | Zum Eintragen braucht es einen Draft. | [Kapitel 10](10-grades-store-and-draft.md) |

## Review

Bevor du weitermachst, prüfe, ob sich dein Code so verhält.

- [ ] Der Quelltext von `App.vue` enthält keine einzige Note mehr.
- [ ] Bei einem bereits bewerteten Fach stehen zehn Namen mit Noten auf dem Bildschirm.
- [ ] `const g: Grade = 6` irgendwo im Code führt zu einem Fehler in `npm run type-check`.
- [ ] `average([])` liefert `null` und nicht `NaN`.
- [ ] `formatAverage(2.3333)` liefert `'2,3'`.
- [ ] Weder `src/lib/` noch `src/data/` enthalten einen Import aus `'vue'`.
- [ ] Ein Import, der mit `@/` beginnt, funktioniert im Browser **und** in `npm run type-check`.
- [ ] `average([1, 2, null])` liefert `1.5`, nicht `1`.
- [ ] Zweimal `createGradeBook()` aufzurufen ergibt zwei unabhängige Objekte.
- [ ] Auch `src/types/` importiert nichts aus `'vue'`.
- [ ] Bei einem Fehler von `vue-tsc` kannst du sagen, welche Zeile die eigentliche Unstimmigkeit ist.

## Commit

Die Daten haben nun ihren eigenen Platz, und die App läuft weiterhin. Sichere diesen Stand.

```bash
git add -A && git commit -m "refactor: move domain model, seed and grade logic into their own modules"
```

## Zum Nachlesen

- [Konzepte: Domänenmodell](../concepts/06-domain-model.md) behandelt die Typen, die Beispieldaten und
  warum die Fachlogik nicht von Vue abhängt.
- [Konzepte: TypeScript](../concepts/03-typescript.md) behandelt Unions, `satisfies`, Type Guards und
  `noUncheckedIndexedAccess`.
- `reference/src/lib/grades.ts` zeigt die fertige Fassung der Berechnungen. Sie enthält einige
  Funktionen, die du erst später ergänzt, etwa `parseGrade` in [Kapitel 11](11-grade-input.md) und
  `passRate` in [Kapitel 14](14-cohort-comparison-chart.md).

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/04-seed-and-types/`](../../steps/04-seed-and-types/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 04
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/04-seed-and-types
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
    GradeBadge.vue ... ✎ geändert
    StatTile.vue
  data/
    seed.ts ..........      ★ neu
    students.ts ......      ★ neu
    subjects.ts ......      ★ neu
  lib/
    grades.ts ........      ★ neu
  types/
    domain.ts ........      ★ neu
  App.vue ............ ✎ geändert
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
tsconfig.app.json .... ✎ geändert
tsconfig.json
tsconfig.node.json
vite.config.ts ....... ✎ geändert
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details open><summary><code>src/components/GradeBadge.vue</code> — geändert</summary>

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

<details open><summary><code>src/App.vue</code> — geändert</summary>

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

<details open><summary><code>tsconfig.app.json</code> — geändert</summary>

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

<details open><summary><code>vite.config.ts</code> — geändert</summary>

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
