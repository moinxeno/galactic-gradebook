# 11 — Abgeleitete Daten und leere Zustände

> **Baust du Schritt für Schritt mit?** Diese Seite gehört zu den Build-Kapiteln
> [13](../build/13-student-dashboard.md) und [14](../build/14-klassenspiegel-chart.md) — dort
> steht, wann du was davon brauchst.

Diese Seite erklärt, wie die Ansichten der Lernenden aus dem Notenbuch berechnet werden, wie der
Klassenspiegel durch seine Bauart anonym bleibt, wie ein Balkendiagramm ohne Bibliothek
funktioniert und warum „noch nichts da" ein eigenes Design braucht.

## Eine Quelle, mehrere Ansichten

Dashboard, Klassenspiegel und Fächerliste lesen dasselbe Notenbuch und berechnen, was sie zeigen.
Keine von ihnen hält eine eigene Kopie, deshalb ist eine gespeicherte Note für die lernende Person
einfach da.

<!-- from: reference/src/views/student/DashboardView.vue -->
```ts
const rows = computed(() => {
  const user = currentUser.value
  if (user === null) return []
  // Die Akademie kommt vom User selbst - dadurch sieht ein Padawan nie ein
  // imperiales Fach, egal was in der URL steht.
  return gradesStore.gradesForStudent(user.id, user.academyId)
})

const ownGrades = computed(() => rows.value.map((row) => row.grade))
const stats = useGradeStats(ownGrades)
```

Die Prüfung auf `null` ist nicht überflüssig, obwohl der Router-Guard sie praktisch
ausschließt. Der Compiler weiß nichts von deinem Guard, und die Alternative — ein `!` — ist
eine Behauptung, die beim nächsten Umbau falsch werden kann. Eine leere Liste
zurückzugeben ist billiger als jede Diskussion darüber.

Ein Detail beim Zugriff auf rollenspezifische Felder:

<!-- example -->
```vue
{{ currentUser && 'matriculationNumber' in currentUser ? currentUser.matriculationNumber : '–' }}
```

`currentUser` ist `User`, also `Student | Lecturer`. Der `in`-Operator grenzt ein — das ist
Narrowing aus [TypeScript](03-typescript.md) an einer Stelle, an der es wirklich hilft.

## Der Klassenspiegel

### Nur Noten, keine Namen

<!-- from: reference/src/views/student/SubjectMirrorView.vue -->
```ts
const classGrades = computed(() => gradesStore.gradesForSubject(props.subjectId))
const stats = useGradeStats(classGrades)
```

`gradesForSubject` liefert **nur die Bewertungen der eigenen Akademie**, in Listenreihenfolge,
ohne Zuordnung zu Personen. Das ist Absicht: was die Ansicht nie erhält, kann sie auch nicht versehentlich
anzeigen. Hätte sie die vollständigen Datensätze und filterte die Namen erst im Template
heraus, wäre die Anonymität eine Frage der Sorgfalt — so ist sie eine Eigenschaft der
Datenstruktur.

Die eigene Note kommt getrennt dazu:

<!-- from: reference/src/views/student/SubjectMirrorView.vue -->
```ts
const ownGrade = computed(() => {
  const user = currentUser.value
  if (user === null) return null
  return gradesStore.gradeOf(props.subjectId, user.id)
})
```

### Platzierung

<!-- from: reference/src/views/student/SubjectMirrorView.vue -->
```ts
const rank = computed(() => {
  const own = ownGrade.value
  if (own === null) return null

  const better = classGrades.value.filter((grade) => grade !== null && grade < own).length
  return { position: better + 1, of: stats.count.value }
})
```

Wer bei gleicher Bewertung dieselbe Platzierung bekommt („geteilt“), ist eine fachliche
Entscheidung — und sie ist die richtige: Zehn Leute nach Bewertung zu sortieren und
durchzunummerieren erzeugt eine Rangfolge, die es nicht gibt.

## Das Balkendiagramm

Fünf Balken, deren Höhe ein Prozentwert ist. Eine Chart-Bibliothek wären ~100 kB für etwas,
das mit Flexbox in zwanzig Zeilen erledigt ist.

<!-- from: reference/src/components/GradeDistributionChart.vue -->
```ts
const peak = computed(() => Math.max(...Object.values(distribution), 1))

const bars = computed(() =>
  GRADES.map((grade) => ({
    grade,
    count: distribution[grade],
    heightPercent: (distribution[grade] / peak.value) * 100,
    share: total.value === 0 ? 0 : Math.round((distribution[grade] / total.value) * 100),
    isOwn: grade === ownGrade,
  })),
)
```

Skaliert wird auf den **größten** Balken, nicht auf die Gesamtzahl: sonst wäre bei einer
gleichmäßigen Verteilung jeder Balken nur ein Fünftel hoch und das Diagramm wirkte flach. Die
`, 1` am Ende von `Math.max(...)` ist die Absicherung gegen Division durch null.

### Die Falle, die dich garantiert erwischt

<!-- example -->
```vue
<!-- SO GEHT ES NICHT -->
<div class="flex h-44 items-end">
  <div v-for="bar in bars" class="flex flex-1 flex-col items-center">
    <span>{{ bar.count }}</span>
    <div :style="{ height: `${bar.heightPercent}%` }" class="w-full bg-grade-1" />
    <span>{{ bar.grade }}</span>
  </div>
</div>
```

Ergebnis: **keine sichtbaren Balken.** Kein Fehler in der Konsole, keine Warnung, die Zahlen
stimmen alle — die Balken sind einfach nicht da.

Der Grund ist CSS, nicht Vue: **eine prozentuale Höhe bezieht sich auf die Höhe des
Elternelements.** Der Elterncontainer hier ist die Spalte, und die hat keine festgelegte Höhe
(`auto`, sie richtet sich nach ihrem Inhalt). Ohne Bezugswert kann der Browser die Prozente
nicht auflösen und behandelt sie wie `auto` — also 0.

Richtig ist eine eigene „Schiene“ mit fester Höhe:

<!-- from: reference/src/components/GradeDistributionChart.vue -->
```vue
<div class="flex items-end gap-2 sm:gap-4">
  <div v-for="bar in bars" :key="bar.grade" class="flex flex-1 flex-col items-center gap-2">
    <span …>{{ bar.count }}</span>

    <div class="flex h-36 w-full items-end">      <!-- feste Höhe = Bezugsgröße -->
      <div
        class="w-full rounded-t-md transition-[height] duration-300"
        :class="[BAR_CLASSES[bar.grade], …, bar.isOwn && 'ring-2 ring-ink']"
        :style="{ height: `${Math.max(bar.heightPercent, 2)}%` }"
      />
    </div>

    <span …>{{ bar.grade }}</span>
    <span …>{{ bar.share }} %</span>
  </div>
</div>
```

Die Beschriftungen liegen **außerhalb** der Schiene. Stünden sie darin, zählten sie zur
Bezugshöhe mit, und 100 % würden überlaufen.

`Math.max(..., 2)` lässt auch einen sehr kleinen Balken noch als Strich erkennen.

### Farben: keine zusammengebauten Klassennamen

<!-- from: reference/src/components/GradeDistributionChart.vue -->
```ts
const BAR_CLASSES: Record<Grade, string> = {
  1: 'bg-grade-1', 2: 'bg-grade-2', 3: 'bg-grade-3', 4: 'bg-grade-4', 5: 'bg-grade-5',
}
```

`` `bg-grade-${bar.grade}` `` funktioniert **nicht**. Tailwind durchsucht deinen Quelltext nach
vollständigen Klassennamen; einen zur Laufzeit zusammengesetzten findet es nie, und die Klasse
landet nicht im CSS. Mehr dazu in [Styling mit Tailwind](12-styling-tailwind.md).

### Zugänglichkeit

<!-- from: reference/src/components/GradeDistributionChart.vue -->
```vue
<div
  role="img"
  :aria-label="
    t('student.barLabel', {
      grade: bar.grade,
      label: t(`grades.labels.${bar.grade}`),
      count: bar.count,
      total,
    })
  "
/>
```

Ein Balken ist ein leeres `<div>`. Ohne Beschriftung ist das Diagramm für einen Screenreader
nicht vorhanden. Zusätzlich stehen Anzahl und Prozentwert als Text daneben — die eigene Note
wird nicht **nur** durch die Umrandung markiert, sondern auch durch die Kennzahl „Meine Note“
darüber. Information nie allein über Farbe oder Form transportieren.

## Leere Zustände

Vier von sechs Fächern sind unbewertet. Das ist der Normalfall, nicht die Ausnahme:

<!-- from: reference/src/views/student/SubjectMirrorView.vue -->
```vue
<EmptyState
  v-if="stats.isEmpty.value"
  :title="t('student.compareEmptyTitle')"
  :description="t('student.compareEmptyBody')"
/>
<GradeDistributionChart v-else :distribution="stats.distribution.value" :own-grade="ownGrade" />
```

Ein Diagramm aus fünf Nullbalken ist keine gute Antwort auf „es gibt noch nichts“.

Die Fach-ID in der URL des Klassenspiegels wird genauso geprüft wie im Formular der Lehrenden,
siehe [Entwürfe und abgeleiteter Zustand](10-entwuerfe-und-abgeleiteter-zustand.md#eine-id-aus-der-url-ist-eine-frage).

**Symptome und Ursachen:** [Fehlerbilder → Formulare, Entwürfe und Diagramme](../nachschlagen/fehlerbilder.md#formulare-entwürfe-und-diagramme)

## In der Referenz

- `reference/src/views/student/DashboardView.vue`, `reference/src/views/student/SubjectMirrorView.vue`
- `reference/src/components/GradeDistributionChart.vue`, `reference/src/components/GradeBadge.vue`,
  `reference/src/components/StatTile.vue`
