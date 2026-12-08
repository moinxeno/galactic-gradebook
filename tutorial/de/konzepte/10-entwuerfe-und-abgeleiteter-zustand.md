# 10 — Entwürfe und abgeleiteter Zustand

> **Baust du Schritt für Schritt mit?** Diese Seite gehört zu den Build-Kapiteln
> [10](../build/10-grades-store-und-draft.md) und [11](../build/11-grade-input.md) — dort steht,
> wann du was davon brauchst.

Diese Seite erklärt das Muster hinter dem Bewertungsformular: eine Kopie bearbeiten, alles
ableiten, was sich ableiten lässt, einmal schreiben. Außerdem die zwei Stellen, an denen Eingaben
von außen, ein getipptes Zeichen oder eine ID in der URL, kein Vertrauen verdienen.

## Entwurf und gespeicherter Stand

Das Formular schreibt beim Tippen nicht in den Store. Es arbeitet auf einer **lokalen Kopie**:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
const draft = ref<Record<StudentId, Grade | null>>({})

function loadDraft() {
  draft.value = gradesStore.gradeMapForSubject(props.subjectId)
  savedAt.value = null
}
```

Deshalb ändert *Zufällig ausfüllen* noch nichts an den echten Daten: der Generator füllt die
Felder, du siehst das Ergebnis und bestätigst. Die Kopie muss eine echte Kopie sein, darum baut
`gradeMapForSubject` ein neues Objekt, statt die Zeile des Stores herauszugeben.

## Ableiten statt mitpflegen

Ob es ungespeicherte Änderungen gibt, ist kein Merker, den jemand setzt und wieder löscht. Es ist
ein Vergleich:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
const isDirty = computed(() =>
  roster.value.some(
    (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
  ),
)
```

*Verwerfen* und der Hinweis „ungespeichert" fallen damit nebenbei ab, ebenso der Zustand nach dem
Speichern:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
function save() {
  gradesStore.saveSubject(props.subjectId, draft.value)
  savedAt.value = new Date()
}
```

Danach ist `isDirty` von selbst `false`, weil es gegen den Store vergleicht. Zurückzusetzen gibt es
nichts. Das ist der Gewinn aus der Regel in [Vue-Reaktivität](04-vue-reactivity.md).

Dasselbe gilt für *Zufällig ausfüllen*: ein neues Objekt statt zehn Einzelzuweisungen heißt
**eine** Zuweisung und **ein** Rendern.

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
function fillRandom() {
  draft.value = randomGradesFor(roster.value.map((student) => student.id))
}
```

Für die Anzeige angereicherte Zeilen, etwa die Fächerliste mit Fortschritt und Durchschnitt,
gehören ebenfalls in ein `computed` und nicht ins Template, wo sie bei jedem Rendern neu
berechnet würden.

<!-- from: reference/src/views/lecturer/SubjectListView.vue -->
```ts
const rows = computed(() =>
  ownSubjects.value.map((subject) => {
    const graded = gradedCountBySubject.value[subject.id] ?? 0

    return {
      subject,
      graded,
      isComplete: graded === studentCount.value,
      average: average(gradesStore.gradesForSubject(subject.id)),
    }
  }),
)
```

## Wenn die Komponente bleibt und die Daten wechseln

<!-- example -->
```ts
watch(() => props.subjectId, loadDraft, { immediate: true })
```

Gehst du von `/lecturer/subjects/f02` zu `/f03`, **wird die Komponente wiederverwendet**: es ist
dieselbe Route mit anderem Parameter. `<script setup>` läuft nicht erneut, ohne diesen Watcher
bleibt also der alte Entwurf stehen, und du trägst Noten für das falsche Fach ein.
`immediate: true` lässt ihn auch beim ersten Rendern laufen.

`<RouterView :key="$route.fullPath" />` würde stattdessen eine neue Komponente pro URL erzwingen.
Das ist der grobe Hammer: er wirft auch Scrollposition und jeden anderen lokalen Zustand weg.

## Den Entwurf nicht verlieren

Ein lokaler Entwurf kann auf zwei Wegen verloren gehen: indem man die View verlässt, oder indem
man in ihr bleibt, während die URL zu einem anderen Fach wechselt. Jeder Weg braucht seinen
eigenen Guard, `onBeforeRouteLeave` und `onBeforeRouteUpdate`. Das Abmelden ist ein dritter Fall:
die Sitzung darf erst enden, **nachdem** die View fragen konnte, deshalb navigiert `signOut()`
zuerst. Die Guards erklärt [Vue Router](07-router.md).

## Text auf der einen Seite, eine Note auf der anderen

Ein `<input>` liefert immer einen String, das Modell will `Grade | null`. `GradeInput` hält deshalb
einen eigenen Text-`ref` und übersetzt in beide Richtungen:

<!-- from: reference/src/components/GradeInput.vue -->
```ts
const model = defineModel<Grade | null>({ required: true })
const text = ref(model.value === null ? '' : String(model.value))
const invalid = ref(false)

// Von außen nach innen: "Zufällig ausfüllen", Fachwechsel
watch(model, (value) => {
  const next = value === null ? '' : String(value)
  if (next !== text.value) {
    text.value = next
    invalid.value = false
  }
})

// Von innen nach außen: Tippen
watch(text, (value) => {
  const parsed = parseGrade(value)
  if (parsed === undefined) {
    invalid.value = true     // ungültig: anzeigen, aber NICHT melden
    return
  }
  invalid.value = false
  model.value = parsed
})
```

**Die zentrale Zusage: ungültige Eingaben werden angezeigt, aber nicht nach oben gemeldet.** Das
Modell ist zu jedem Zeitpunkt gültig. Tippt jemand eine 9, steht „nur 1–5" am Feld und die
vorherige Note bleibt unangetastet. Der Vergleich `if (next !== text.value)` verhindert, dass sich
die beiden Watcher endlos gegenseitig füttern.

Abgelehnter Text darf auch nicht stehen bleiben, sonst zeigt das Feld eine 9, während die alte Note
zählt. Beim Verlassen des Felds kommt der Wert des Modells zurück:

<!-- from: reference/src/components/GradeInput.vue -->
```ts
function restore() {
  if (invalid.value) text.value = String(model.value ?? '')
}
```

Die Fehlermeldung ist über `aria-describedby` mit dem Feld verbunden, und jedes der vielen Felder
auf der Seite braucht dafür eine eigene ID. Die liefert `useId()`.

## Beim Hineingeben normalisieren

`noUncheckedIndexedAccess` (siehe [TypeScript](03-typescript.md)) bedeutet: `draft[student.id]`
kann `undefined` sein, das Feld will aber `Grade | null`:

<!-- example -->
```vue
<!-- Typfehler: draft[student.id] ist Grade | null | undefined,
     GradeInput will aber Grade | null -->
<GradeInput v-model="draft[student.id]" />
```

Deshalb wird `v-model` in seinen zwei Hälften ausgeschrieben und der Wert beim Hineingeben
normalisiert:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```vue
<GradeInput
  :model-value="draft[student.id] ?? null"
  …
  @update:model-value="(value) => (draft[student.id] = value)"
/>
```

Die Komponente bekommt außerdem ein `label`, das zu ihrem `aria-label` wird. Ohne das kündigt ein
Screenreader zehn gleiche Textfelder an.

## Eine ID aus der URL ist eine Frage

`/lecturer/subjects/f99` darf nicht abstürzen, und ein Sith-Fach darf sich für einen Jedi nicht
öffnen. Die ID nachzuschlagen reicht nicht, denn die Sammlung findet *jedes* Fach:

<!-- from: reference/src/views/lecturer/GradeEntryView.vue -->
```ts
const subject = computed(() => {
  const found = subjects.byId(props.subjectId)
  if (found === undefined || academy.value === null) return undefined
  return found.academyId === academy.value.id ? found : undefined
})
```

Ein fremdes Fach wird behandelt wie eines, das es nicht gibt. Kommt eine Kennung aus der URL,
gehört die Frage dazu: *darf diese Person das überhaupt sehen?* Genau diese Prüfung habe ich beim
Bau der Referenz zuerst vergessen: ein Rekrut der Rebellen konnte über die Adresszeile den
Klassenspiegel der Sith lesen.

**Symptome und Ursachen:** [Fehlerbilder → Formulare, Entwürfe und Diagramme](../nachschlagen/fehlerbilder.md#formulare-entwürfe-und-diagramme)

## In der Referenz

- `reference/src/views/lecturer/GradeEntryView.vue` — Entwurf, `isDirty`, beide Guards, Zugriffsprüfung
- `reference/src/views/lecturer/SubjectListView.vue` — angereicherte Zeilen
- `reference/src/components/GradeInput.vue`
- `reference/src/components/__tests__/GradeInput.spec.ts` — „ungültige Eingaben werden nicht gemeldet"
- `reference/src/views/__tests__/GradeEntryView.spec.ts` — ungespeicherte Arbeit übersteht ein „Nein"
