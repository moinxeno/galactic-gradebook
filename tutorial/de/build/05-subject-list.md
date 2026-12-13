# Kapitel 05 — Die Fächerliste

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Domänenmodell](../concepts/06-domain-model.md)

## Wo du stehst

Die Seed-Daten enthalten sechs Fächer und zehn Lernende, und `lib/grades.ts` übernimmt die Berechnungen.
Die Seite zeigt jedoch immer nur das eine Fach, das fest im Quelltext steht.

## Was dazukommt

Du ergänzt eine Übersicht **aller** Fächer in einer Tabelle, die zeigt, wie weit jedes bewertet ist und
welchen Durchschnitt es hat. Ein Klick wechselt zum gewählten Fach. Vorerst merken wir uns die Wahl in
einem `ref` und verzichten auf einen Router, damit du spürst, was diesem Ansatz fehlt.

```mermaid
flowchart TD
  App["App.vue<br/>+ rows computed<br/>+ selectedId ref"] --> Seed["data/seed.ts"]
  App --> Lib["lib/grades.ts"]
  App --> Badge["GradeBadge.vue"]
  App --> Tile["StatTile.vue"]
  classDef new stroke-width:3px
  class App new
```

## Der Weg

Zwei Dateien ändern sich: `src/data/seed.ts` (eine Zeile wird zum Sortierschlüssel) und `src/App.vue`
(Script und Template werden beide umgebaut). Tippe den Code selbst ab; der Text sagt dir, warum er so
aussieht.

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine Seite
> von dem ab, was der Text verspricht, führe `scripts/compare.sh 05` im Tutorial-Repository aus: Das
> Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar nicht
> weiterkommst, kopierst du mit `scripts/compare.sh 05 --copy src/App.vue` eine einzelne Datei.
> Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Sortiere die Fächer in `seed.ts`.** Die Fächer sollen nach Semester geordnet sein und innerhalb
   eines Semesters nach ihrer Nummer. Die Sortierung ist eine Eigenschaft der Daten und gehört deshalb
   nach `seed.ts` und nicht in die View. Statt eines zweistufigen Vergleichs genügt ein einziger
   Sortierschlüssel. Ersetze in `src/data/seed.ts` die Zeile `export const subjects = …` durch:

   **✎ `src/data/seed.ts`** — geändert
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

   Das Semester bestimmt das Ergebnis, weil sein Beitrag immer größer ist als alles, was die Fachnummer
   hinzufügen kann. `sortKey` lässt sich oberhalb der Stelle verwenden, an der es definiert ist, weil
   JavaScript `function`-Deklarationen im ganzen Modul verfügbar macht.

   **Probier's aus:** Sobald die Tabelle steht (Schritt 5), vertausche `a` und `b` im Vergleich, sodass
   dort `sortKey(b) - sortKey(a)` steht. Die Tabelle beginnt nun mit dem höchsten Semester. Warum
   entscheidet eine einzige Subtraktion über die Reihenfolge, und was ginge schief, wenn der Faktor
   `1000` nur `1` wäre und ein Fach die Nummer `f12` hätte? Mach danach alles wieder rückgängig.

2. **Bereite die Zeilen vor.** Nun `src/App.vue`. Öffne die Datei und baue den Teil `<script setup>`
   um. Die Imports bleiben bis auf eine Änderung: `SubjectId` ist neu. Lösche die Konstanten
   `subjectId`, `subject`, `grades` und `stats`, denn die Seite zeigt nicht mehr ein festes Fach. `book`
   bleibt. Ergänze nach `book` die Hilfsfunktion `gradesOf(subjectId)`, die die Noten eines Fachs in der
   Reihenfolge der Liste der Lernenden einsammelt. Es ist die eine Zeile aus Kapitel 04, nun als
   Funktion, weil die Tabelle sie für jedes Fach braucht:

   **✎ `src/App.vue`** — geändert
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

   Eine Tabellenzeile zeigt mehr als das Fach selbst, nämlich auch seinen Fortschritt und seinen
   Durchschnitt. Berechne diese Werte einmal in einem `computed` und nicht im Template, wo die
   Berechnung bei jedem Neuzeichnen der Seite erneut liefe:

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

   **Probier's aus:** Schreibe `console.log('gradesOf', subjectId)` als erste Zeile in `gradesOf`,
   speichere und öffne die Konsole des Browsers. Klicke dich dann durch die Seite. Sobald die Tabelle
   funktioniert, siehst du, wie selten die Zeilen neu berechnet werden. Genau das ist der Sinn eines
   `computed`.

3. **Ergänze die Kennzahlen.** Die Seite zeigt die Anzahl der Fächer, die Anzahl der noch nicht
   vollständig bewerteten Fächer und den Gesamtdurchschnitt. Für den letzten ist `flatMap` das richtige
   Werkzeug, denn es verbindet die Noten aller Fächer zu einer Liste, auf die du dann `average`
   anwenden kannst:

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

4. **Merke dir die Auswahl.** Solange `selectedId` den Wert `null` hat, zeigt die Seite die Liste.
   Andernfalls zeigt sie die Noten des gewählten Fachs zusammen mit einem Button, der zurückführt.
   Ergänze das am Ende des Scripts, oberhalb von `</script>`:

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

   Das Script ist fertig. Bis du in den nächsten beiden Schritten das Template ersetzt hast, zeigt die
   Seite einen Fehler, weil das alte Template noch von `subject` und `stats` spricht. Das ist erwartet.

5. **Baue die Liste.** Ersetze das gesamte `<template>` durch die Listenansicht. Wir nehmen ein echtes
   `<table>` mit `<thead>` und `<tbody>`, weil dies tatsächlich tabellarische Daten *sind* und
   Screenreader dann Zeilen und Spalten richtig ansagen können. Jede Zeile braucht
   `:key="row.subject.id"`:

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

   Die Spalten sind das Fach (Name, Kürzel und ECTS), das Semester, der Fortschritt (`graded / total`),
   der Durchschnitt und der Button. `v-if` und `v-else` stehen hier an einem `<template>`-Element, das
   mehrere Elemente gruppiert, ohne selbst eines auf der Seite zu erzeugen.

6. **Baue die Detailansicht.** Direkt unter dem schließenden `</template>` der Liste, noch innerhalb
   von `<main>`, kommt der zweite Zweig. Er zeigt die Noten des gewählten Fachs, eine Zeile je
   Lernender oder Lernendem, und darunter, wie oft jede Note vorkommt:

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

   Speichere. Die Tabelle sollte nun die Fächer auflisten, und ein Klick auf *Assess* zeigt die
   Lernenden.

   **Probier's aus:** Leere das Objekt `PREFILLED` in `seed.ts` und sieh zu, wie der Gesamtdurchschnitt
   zu `–` wird. Gib dann einem dritten Fach ein paar Noten und beobachte, wie sein Fortschritt von
   Bernstein auf Grün wechselt, sobald alle zehn eingetragen sind.

### Feinschliff

Die Klassen im Template machen die Tabelle auch ohne Designsystem lesbar. Das `<table>` verwendet
`w-full text-left text-sm`, die Kopfzeile ist `text-slate-500` mit einem Rahmen unten, und der Körper
nutzt `divide-y divide-slate-200` für Linien zwischen den Zeilen. `hover:bg-slate-100` an jeder Zeile
zeigt unaufdringlich, zu welcher Zeile ein Button gehört. Die Fortschrittszelle wird je nach Zustand
über eine Bedingung in `:class` gefärbt. Du kannst `class` und `:class` am selben Element verwenden,
Vue führt beide zusammen. Die Buttons bekommen `text-sky-700 hover:underline`, damit sie wie Links
aussehen, was passt, weil sie navigieren.

Widerstehe vorerst dem Drang, mehr Farben und Styling hinzuzufügen. Diese Arbeit lohnt sich erst, wenn du
weißt, welche Komponenten die App tatsächlich braucht. Darum geht es in
[Kapitel 17](17-tailwind-layout.md).

## Was noch vereinfacht ist

Die Liste funktioniert, aber einige ihrer Entscheidungen sind vorläufig.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Das gewählte Fach steht in einem `ref` und nicht in der URL. | Du wirst selbst sehen, warum das nicht reicht. | [Kapitel 06](06-router-two-views.md) |
| Liste und Detailansicht teilen sich eine Datei. | Zwei getrennte Views brauchen zuerst einen Router. | [Kapitel 06](06-router-two-views.md) |
| Die Notenmatrix ist eine lokale Variable in `App.vue`. | Ein gemeinsamer Store kommt später. | [Kapitel 10](10-grades-store-and-draft.md) |
| Alle sehen alle Fächer. | Es gibt noch keine Anmeldung. | [Kapitel 08](08-auth-store.md), [Kapitel 15](15-four-academies.md) |
| Die Tabelle ist ein schlichtes `<table>`. | Eine wiederverwendbare Tabellenkomponente lohnt erst bei mehreren Tabellen. | [Kapitel 16](16-base-components.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Die Tabelle führt sechs Fächer auf, nach Semester geordnet.
- [ ] Zwei Fächer zeigen `10 / 10`, vier zeigen `0 / 10`.
- [ ] Der Gesamtdurchschnitt ist plausibel, und er wird zu `–`, wenn du `PREFILLED` leerst.
- [ ] Ein Klick auf *Assess* zeigt die zehn Lernenden dieses Fachs.
- [ ] Achte nun darauf, was **fehlt**. Lädst du neu, während du ein Fach ansiehst, landest du wieder auf
      der Liste, und du kannst niemandem einen Link auf ein Fach schicken. Das ist der Grund für
      [Kapitel 06](06-router-two-views.md).

## Commit

Die App gibt nun einen Überblick über alle Fächer. Sichere diesen Stand, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: subject list with progress and average"
```

## Zum Nachlesen

- [Konzepte: Domänenmodell](../concepts/06-domain-model.md) behandelt die Beispieldaten,
  Sortierschlüssel und das Rechnen mit Bewertungen.
- `reference/src/views/lecturer/SubjectListView.vue` verwendet dieselbe Idee vorbereiteter Zeilen,
  zusammen mit einem Store und den Akademien.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/05-subject-list/`](../../steps/05-subject-list/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 05
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/05-subject-list
```

**2 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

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
    seed.ts .......... ✎ geändert
    students.ts
    subjects.ts
  lib/
    grades.ts
  types/
    domain.ts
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
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details open><summary><code>src/data/seed.ts</code> — geändert</summary>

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

<details open><summary><code>src/App.vue</code> — geändert</summary>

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
