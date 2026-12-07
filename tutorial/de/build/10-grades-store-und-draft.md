# Kapitel 10 — Bewertungen eintragen und speichern

> **Zeit:** ca. 1,5–2 h
> **Konzepte:** [Pinia](../konzepte/08-pinia.md),
> [Ansicht der Lehrenden](../konzepte/10-dozenten-view.md)

## Wo du stehst

Anmeldung, geschützte Routen, Fächerliste und Formular. Jede View baut sich mit
`createGradeBook()` ihre eigene, nur lesende Notenmatrix — die Liste weiß nicht, was im
Formular passiert, und das Formular kann noch nichts ändern.

## Was dazukommt

Ein `grades`-Store als gemeinsame Quelle der Wahrheit, und ein **Draft** im Formular: eine
lokale Kopie, die erst beim Speichern in den Store wandert.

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

1. **`src/stores/grades.ts`** mit `book = ref(createGradeBook())` und den Zugriffsfunktionen:

   | Funktion | Zweck |
   | --- | --- |
   | `gradesForSubject(subjectId)` | die Noten eines Fachs, in der Reihenfolge der Lernenden |
   | `gradeMapForSubject(subjectId)` | dieselben Daten als Objekt — eine **flache Kopie** für den Draft |
   | `gradeOf(subjectId, studentId)` | eine einzelne Note |
   | `saveSubject(subjectId, draft)` | übernimmt einen ganzen Draft — nur Werte, die `isGrade` bestehen |
   | `gradedCountBySubject` | `computed`: Fach-ID → Anzahl vergebener Noten |

   `gradeMapForSubject` liefert absichtlich eine Kopie. Ohne sie würde jeder Tastendruck im
   Formular direkt den Store ändern — und „Verwerfen" wäre unmöglich.

   `saveSubject` ist **ein** Aufruf statt vieler einzelner Setter. Ein Schreibvorgang heißt
   später auch genau ein Schreiben in den `localStorage`
   ([Kapitel 12](12-localstorage-composable.md)).

2. **Der Draft in `GradeEntryView`:**

   ```ts
   const draft = ref<Record<string, Grade | null>>({})
   const savedAt = ref<Date | null>(null)

   function loadDraft() {
     draft.value = gradesStore.gradeMapForSubject(props.subjectId)
     savedAt.value = null
   }
   ```

3. **Der Watcher, ohne den die View kaputt ist:**

   ```ts
   watch(() => props.subjectId, loadDraft, { immediate: true })
   ```

   Wechselst du von `/lecturer/subjects/f02` zu `/f03`, wird die Komponente
   **wiederverwendet** — `<script setup>` läuft nicht erneut, und der alte Draft bleibt stehen.
   Du trägst Noten ins falsche Fach ein. Das ist der Bug, vor dem
   [Kapitel 06](06-router-zwei-views.md) gewarnt hat.

   Zwei Stolperfallen auf einmal: `watch(props.subjectId, …)` funktioniert **nicht** (du
   übergibst den Wert, nicht die Quelle), und ohne `immediate: true` ist beim ersten Rendern
   alles leer.

4. **`isDirty` ableiten statt pflegen:**

   ```ts
   const isDirty = computed(() =>
     students.some((s) => draft.value[s.id] !== gradesStore.gradeOf(props.subjectId, s.id)),
   )
   ```

   Nach dem Speichern ist `isDirty` von selbst `false` — es vergleicht mit dem Store. Du musst
   nichts zurücksetzen. Das ist der Gewinn der Regel aus
   [Vue-Reaktivität](../konzepte/04-vue-reactivity.md): ableiten statt pflegen.

5. **Drei Buttons:** *Clear*, *Discard* und *Save* (die letzten beiden nur aktiv bei
   `isDirty`), dazu ein Hinweis „Unsaved changes" oder „Saved at HH:MM:SS". *Discard* ruft
   einfach `loadDraft` erneut auf.

6. **Die Eingabefelder** bleiben vorerst nackte `<input type="number">`, eins pro Zeile, direkt
   an den Draft gebunden:

   ```vue
   <input v-model.number="draft[student.id]" type="number" min="1" max="5" />
   ```

   `.number` ist ein Modifier von `v-model`: Er wandelt den Text auf dem Weg hinein in eine Zahl
   um. Das ist absichtlich naiv — tippst du eine 9, steht die 9 im Draft. `saveSubject` filtert
   sie beim Speichern heraus, weil es nur annimmt, was `isGrade` besteht, aber der Draft selbst
   ist falsch. Diese Lücke schließt [Kapitel 11](11-grade-input.md).

   Jedes Feld bekommt ein `aria-label` (`Assessment for Ahsoka Tano`), weil es pro Zeile keine
   sichtbare Beschriftung gibt.

7. **Die Liste zieht mit.** `SubjectListView` liest jetzt aus dem Store —
   `const { gradedCountBySubject } = storeToRefs(gradesStore)` für den State und
   `gradesStore.gradesForSubject(...)` für die Funktion. Speichere im Formular, und auf dem
   Rückweg ist der Fortschritt aktualisiert, ohne dass du etwas von Hand abgleichst. Beide Views
   verlieren ihren `createGradeBook()`-Aufruf und das doppelte `gradesOf`.

### Feinschliff

- Die Statushinweise sind farbige Kästen: `rounded bg-amber-50 px-3 py-2 text-sm text-amber-800`
  für ungespeichert, dasselbe mit `emerald` für gespeichert. Blasser Hintergrund mit dunklem
  Text im selben Farbton — das Standardrezept für einen lesbaren Hinweis.
- `disabled:opacity-50` und `disabled:cursor-not-allowed` an den Buttons: noch ein
  Varianten-Präfix, diesmal für einen Zustand des Elements selbst.

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Eine `9` im Feld verdirbt den Draft | robuste Eingabe ist das nächste Kapitel | [Kapitel 11](11-grade-input.md) |
| Kein „Zufällig ausfüllen" | erst muss es den Draft geben | [Kapitel 11](11-grade-input.md) |
| Wegnavigieren verwirft ungespeicherte Änderungen stillschweigend | `onBeforeRouteLeave` kommt gleich | [Kapitel 11](11-grade-input.md) |
| Ein Reload setzt alle Noten auf den Seed zurück | Persistenz bekommt ein eigenes Kapitel | [Kapitel 12](12-localstorage-composable.md) |
| Der Store kennt jedes Fach für jede Person | ohne Akademien gibt es keine Trennlinie | [Kapitel 15](15-vier-akademien.md) |
| Kennzahlen von Hand gerechnet | `useGradeStats` bündelt das | [Kapitel 14](14-klassenspiegel-chart.md) |

## Review

- [ ] Ein leeres Fach öffnen, Noten eintragen → „unsaved" erscheint
- [ ] Der Store ist noch **unverändert** (in den Vue DevTools prüfen)
- [ ] *Discard* stellt den alten Stand wieder her
- [ ] *Save* → der Hinweis wechselt, und die Fächerliste zeigt den neuen Fortschritt
- [ ] Ein Fachwechsel über die Liste zeigt die **richtigen** Noten, nicht die vorigen
- [ ] `/lecturer/subjects/f03` direkt aufgerufen zeigt sofort die Noten, keine leeren Felder

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "feat: Noten im Store speichern, Draft im Formular"
```

## Zum Nachlesen

- [Konzepte: Ansicht der Lehrenden](../konzepte/10-dozenten-view.md) — Draft vs. gespeicherter Stand, der Watcher im Detail
- [Konzepte: Pinia](../konzepte/08-pinia.md) — Setup-Stores
- `reference/src/stores/grades.ts` — dieselben Funktionen, plus `rosterFor` für die Akademien

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/10-grades-store-and-draft/`](../../../steps/10-grades-store-and-draft/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/10-grades-store-and-draft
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
    grades.ts  ★ neu
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue  ✎ geändert
      SubjectListView.vue  ✎ geändert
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

<details><summary><code>src/views/lecturer/GradeEntryView.vue</code> — geändert</summary>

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

<details><summary><code>src/views/lecturer/SubjectListView.vue</code> — geändert</summary>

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
