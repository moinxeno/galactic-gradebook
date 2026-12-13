# Kapitel 10 — Bewertungen eintragen und speichern

> **Zeit:** ca. 1,5–2 h
> **Konzepte:** [Pinia](../concepts/08-pinia.md),
> [Entwürfe und abgeleiteter Zustand](../concepts/10-drafts-and-derived-state.md)

## Wo du stehst

Du hast eine Anmeldung, geschützte Routen, eine Fächerliste und eine View für ein einzelnes Fach.
Allerdings baut sich jede View mit `createGradeBook()` ihre eigene, nur lesbare Notenmatrix. Die Liste
weiß nicht, was in der anderen View passiert, und diese kann noch nichts ändern.

## Was dazukommt

Du führst einen Store `grades` als einzige Quelle der Wahrheit ein, den beide Views teilen. Außerdem
bekommt das Formular einen **Draft**: eine lokale Kopie der Noten, die erst in den Store wandert, wenn die
lehrende Person speichert. So kann man etwas ausprobieren und es sich anders überlegen.

```mermaid
flowchart TD
  List["SubjectListView.vue"] --> Grades["+ stores/grades.ts"]
  Entry["GradeEntryView.vue<br/>+ draft ref<br/>+ isDirty computed"] --> Grades
  Grades --> Seed["data/seed.ts"]
  Grades --> Lib["lib/grades.ts"]
  classDef new stroke-width:3px
  class Grades,Entry new
```

**Wem welcher State gehört:**

```mermaid
flowchart LR
  subgraph Store["stores/grades.ts — geteilt, dauerhaft"]
    Book["book: GradeBook"]
  end
  subgraph View["GradeEntryView — lokal, flüchtig"]
    Draft["draft: Record&lt;StudentId, Grade | null&gt;"]
  end
  Book -->|loadDraft| Draft
  Draft -->|saveSubject| Book
  Draft -.->|vergleichen| Dirty["isDirty"]
  Book -.-> Dirty
```

## Der Weg

Drei Dateien ändern sich: Du legst `src/stores/grades.ts` neu an und baust `GradeEntryView.vue` und
`SubjectListView.vue` unter `src/views/lecturer/` um. Tippe den Code selbst ab; der Text sagt dir,
warum er so aussieht.

> **Wenn etwas nicht passt.** Führe `scripts/compare.sh 10` im Tutorial-Repository aus: Das Skript
> öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar nicht
> weiterkommst, kopierst du mit `scripts/compare.sh 10 --copy src/stores/grades.ts` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Lege `src/stores/grades.ts` an** mit `book = ref(createGradeBook())` und Funktionen für den Zugriff:

   | Funktion | Zweck |
   | --- | --- |
   | `gradesForSubject(subjectId)` | Liefert die Noten eines Fachs in der Reihenfolge der Lernenden. |
   | `gradeMapForSubject(subjectId)` | Liefert dieselben Daten als Objekt, als **flache Kopie** für den Draft. |
   | `gradeOf(subjectId, studentId)` | Liefert eine einzelne Note. |
   | `saveSubject(subjectId, draft)` | Übernimmt einen ganzen Draft und akzeptiert nur Werte, die `isGrade` bestehen. |
   | `gradedCountBySubject` | Ein `computed`, das jeder Fach-ID die Anzahl vergebener Noten zuordnet. |

   Beginne mit dem Zustand und den drei Funktionen, die ihn lesen:

   **★ `src/stores/grades.ts`** — neue Datei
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

   Dass `gradeMapForSubject` eine Kopie liefert, ist wichtig. Ohne sie würde jeder Tastendruck im
   Formular direkt den Store ändern, und es gäbe nichts mehr, wohin man beim Verwerfen zurückkehren
   könnte.

   **Probier's aus:** Ersetze die letzte Zeile von `gradeMapForSubject` kurz durch `return row`.
   Sobald das Formular funktioniert (Schritt 7), tippe eine Note, ohne zu speichern, und sieh dir den
   Store in den Vue DevTools an: Er ändert sich mit jedem Tastendruck, und *Discard* bringt nichts mehr
   zurück. Stelle dann die Kopie wieder her.

   Mach direkt unter `gradeOf` weiter, noch innerhalb der Store-Funktion. Jetzt kommen der
   Schreibweg, der Fortschrittszähler und das `return`:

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

   Gespeichert wird mit **einem** Aufruf von `saveSubject` statt mit vielen kleinen. Später heißt das
   auch, dass die Daten genau einmal in den `localStorage` geschrieben werden
   ([Kapitel 12](12-localstorage-composable.md)).

2. **Nutze den Store in `GradeEntryView`.** Öffne `src/views/lecturer/GradeEntryView.vue` und baue den
   Anfang des Scripts um. Die View baut sich kein eigenes `createGradeBook()` mehr, sondern holt sich
   den Store, und sie braucht `ref` und `watch`, den Store, ein paar weitere Hilfsfunktionen und
   `StatTile`. Ersetze die Imports und die Zeile `const book = createGradeBook()`:

   **✎ `src/views/lecturer/GradeEntryView.vue`** — geändert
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

3. **Lege den Draft an.** Lösche unter dem `computed` `subject` das alte `computed` `grades` und setze
   an seine Stelle den Draft:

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

4. **Ergänze den Watcher, der den Draft neu lädt.** Ohne ihn ist die View fehlerhaft:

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

   Erinnere dich an [Kapitel 06](06-router-two-views.md): Vue behält dieselbe View, wenn der Router
   direkt von einer Fach-URL zur nächsten wechselt. Der `<script setup>`-Block läuft dann nicht erneut,
   ein nur einmal geladener Draft bliebe stehen, und eine lehrende Person könnte die Noten eines Fachs
   in ein anderes speichern. Deine App hat noch keinen Link, der so zwischen Fächern springt, aber die
   Browser-Historie kann es, und ein später ergänzter „Nächstes Fach“-Link würde es ebenfalls tun. Der
   Watcher schützt dich in allen diesen Fällen.

   Diese Zeile vermeidet zwei verbreitete Fehler. `watch(props.subjectId, …)` zu schreiben funktioniert
   **nicht**, denn das übergibt den aktuellen Wert statt einer Möglichkeit, ihn zu beobachten. Und ohne
   `immediate: true` liefe der Watcher erst nach der ersten Änderung, das Formular wäre also zunächst
   leer.

5. **Leite ab, was die View wissen muss.** Die Kennzahlen oben lesen nun den Draft statt des Stores,
   du brauchst also die Noten des Drafts als Liste. Außerdem muss die View wissen, ob es ungespeicherte
   Änderungen gibt. Statt ein Flag von Hand zu setzen, vergleichst du den Draft mit dem Store. Ergänze
   beides unter dem Watcher, danach die beiden Funktionen, die die Buttons aufrufen:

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

   Nach dem Speichern wird `isDirty` von selbst `false`, weil Draft und Store nun übereinstimmen. Du
   musst nichts zurücksetzen. Das ist der Gewinn aus der Regel in
   [Vue-Reaktivität](../concepts/04-vue-reactivity.md): Werte ableiten, statt sie zu pflegen.

   **Probier's aus:** Entferne `{ immediate: true }` aus dem Watcher und lade die Seite neu. Das
   Formular ist leer, weil vor der ersten Änderung nichts den Draft lädt. Setze es wieder ein.

6. **Ergänze Kennzahlen, Buttons und Statusmeldung.** Im Template kommen direkt unter dem Block mit dem
   Namen des Fachs und oberhalb des `<ul>` drei Dinge dazu. Zuerst die zwei Kacheln, die nun den Draft
   lesen. Dann drei Buttons, *Clear*, *Discard* und *Save*, von denen die letzten beiden nur aktiv sind,
   solange `isDirty` wahr ist. *Discard* ruft einfach `loadDraft` erneut auf. Zuletzt ein kurzer
   Hinweis, der entweder „Unsaved changes“ oder „Saved at HH:MM:SS“ zeigt:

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

7. **Ersetze die Badges durch Eingabefelder.** Nun die Liste. Die `v-for`-Schleife braucht den `index`
   nicht mehr, weil die Felder über die ID der oder des Lernenden an den Draft gebunden sind. Ersetze
   die Zeile `<GradeBadge>` durch ein schlichtes Zahlenfeld, das direkt an den Draft gebunden ist, und
   lass die Verteilung darunter `draftGrades` statt `grades` lesen. Schreibe das `<ul>` und das
   darunterstehende `<p>` so um:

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

   `.number` ist ein Modifikator von `v-model`, der den Text in eine Zahl umwandelt. Das Feld ist
   absichtlich naiv: Tippst du eine 9, steht im Draft eine 9. `saveSubject` filtert sie beim Speichern
   heraus, weil es nur Werte akzeptiert, die `isGrade` bestehen, aber bis dahin ist der Draft falsch.
   Diese Lücke schließt [Kapitel 11](11-grade-input.md).

   Das `aria-label`, etwa `Assessment for Ahsoka Tano`, steht dort, weil die Zeilen kein eigenes
   sichtbares Label haben und ein Screenreader sonst nicht wüsste, welches Feld er vorliest.

   Speichere. Öffne ein Fach, tippe ein paar Noten, drücke *Save*, und der Hinweis wechselt.

8. **Lass die Liste mitziehen.** Auch `SubjectListView` liest nun aus dem Store, damit ein Speichern im
   Formular in der Liste ankommt. Öffne `src/views/lecturer/SubjectListView.vue` und ersetze das Script.
   Den Zustand holst du mit `storeToRefs`, und für die Funktion rufst du
   `gradesStore.gradesForSubject(...)` auf. Beide Views können nun ihren `createGradeBook()`-Aufruf und
   die doppelte Hilfsfunktion loswerden:

   **✎ `src/views/lecturer/SubjectListView.vue`** — geändert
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

   Das Template der Liste bleibt, wie es ist. Wenn du im Formular speicherst und zurückgehst, ist der
   Fortschritt bereits aktuell, ohne dass Code Werte zwischen den Views kopiert.

### Feinschliff

Die Statusmeldungen sind farbige Kästen: `rounded bg-amber-50 px-3 py-2 text-sm text-amber-800` für
ungespeicherte Änderungen und dasselbe mit `emerald` für ein erfolgreiches Speichern. Ein heller
Hintergrund mit dunklem Text im selben Farbton ist ein verlässliches Rezept für einen Hinweis, der
leicht zu lesen ist. Bei den Buttons nutzen `disabled:opacity-50` und `disabled:cursor-not-allowed`
ein weiteres Varianten-Präfix, diesmal eines, das auf einen Zustand des Elements selbst reagiert,
damit man sieht, welche Aktionen gerade möglich sind.

## Was noch vereinfacht ist

Das Speichern funktioniert, aber das Formular ist noch nicht robust.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Eine in ein Feld getippte `9` landet im Draft. | Robuste Eingabe ist das nächste Kapitel. | [Kapitel 11](11-grade-input.md) |
| Die Felder lassen sich nicht zufällig ausfüllen. | Zuerst musste es den Draft geben. | [Kapitel 11](11-grade-input.md) |
| Beim Verlassen der Seite gehen ungespeicherte Änderungen still verloren. | Ein Guard dafür kommt gleich. | [Kapitel 11](11-grade-input.md) |
| Ein Neuladen setzt alle Noten auf die Beispieldaten zurück. | Das dauerhafte Speichern bekommt ein eigenes Kapitel. | [Kapitel 12](12-localstorage-composable.md) |
| Der Store kennt für alle alle Fächer. | Ohne Akademien gibt es keine Trennlinie. | [Kapitel 15](15-four-academies.md) |
| Die Kennzahlen werden von Hand berechnet. | Ein Composable wird sie bündeln. | [Kapitel 14](14-cohort-comparison-chart.md) |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Öffnest du ein Fach ohne Noten und trägst welche ein, erscheint der Hinweis auf ungespeicherte
      Änderungen.
- [ ] Der Store ist zu diesem Zeitpunkt noch **unverändert**, was du in den Vue DevTools bestätigen
      kannst.
- [ ] *Discard* stellt die vorherigen Noten wieder her.
- [ ] Nach *Save* wechselt der Hinweis, und die Fächerliste zeigt den neuen Fortschritt.
- [ ] Öffne `f01`, kehre mit dem Link *All subjects* zur Liste zurück, öffne `f04` und führe dann in der
      Browserkonsole `history.go(-2)` aus. Du springst direkt zurück zu `f01`, und das Formular zeigt die
      Noten von `f01`, nicht die von `f04`.
- [ ] Ein direkter Aufruf von `/lecturer/subjects/f01` zeigt sofort dessen Noten und keine leeren Felder.

## Commit

Lehrende können nun Noten eintragen. Das ist ein guter Stand zum Sichern.

```bash
git add -A && git commit -m "feat: save grades in the store, draft in the form"
```

## Zum Nachlesen

- [Konzepte: Entwürfe und abgeleiteter Zustand](../concepts/10-drafts-and-derived-state.md) erörtert den Unterschied zwischen
  Draft und gespeichertem Stand und erklärt den Watcher im Detail.
- [Konzepte: Pinia](../concepts/08-pinia.md) erklärt Setup-Stores.
- `reference/src/stores/grades.ts` enthält dieselben Funktionen, ergänzt um `rosterFor` für die
  Akademien.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/10-grades-store-and-draft/`](../../steps/10-grades-store-and-draft/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 10
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/10-grades-store-and-draft
```

**3 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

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
    grades.ts ...............      ★ neu
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue .... ✎ geändert
      SubjectListView.vue ... ✎ geändert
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
package-lock.json  (generiert)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details><summary><code>src/stores/grades.ts</code> — neu</summary>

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

<details open><summary><code>src/views/lecturer/GradeEntryView.vue</code> — geändert</summary>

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

<details open><summary><code>src/views/lecturer/SubjectListView.vue</code> — geändert</summary>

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
