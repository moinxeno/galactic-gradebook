# 04 — Vue: Reaktivität und Templates

> **Baust du Schritt für Schritt mit?** Diese Seite gehört zu den Build-Kapiteln
> [01](../build/01-first-grades.md) und [03](../build/03-raw-input.md) — dort steht, wann du was
> davon brauchst.

Diese Seite erklärt, wie eine Single-File-Komponente aufgebaut ist, worin sich `ref`,
`computed` und `watch` unterscheiden und was ein Template kann.

## Das Grundprinzip

Vue ist **deklarativ**: du beschreibst, wie die Oberfläche bei einem gegebenen Zustand
aussehen soll. Ändert sich der Zustand, aktualisiert Vue die betroffenen Stellen im DOM.

> **Anders als du es kennst**
> Kein `document.querySelector`, kein `element.textContent = ...`. Du fasst das DOM nicht an.
> Du änderst eine Variable, und Vue kümmert sich um den Rest. Wenn du in einer Vue-App
> `querySelector` schreibst, ist fast immer etwas anderes falsch.

## Die Single-File-Komponente

<!-- example -->
```vue
<script setup lang="ts">
import { ref, computed } from 'vue'

const counter = ref(0)
const doubled = computed(() => counter.value * 2)

function increment() {
  counter.value += 1
}
</script>

<template>
  <p>{{ counter }} × 2 = {{ doubled }}</p>
  <button @click="increment">More</button>
</template>

<style scoped>
p { font-weight: 600; }
</style>
```

Drei Blöcke: Logik, Markup, Stil — für **eine** Komponente, in **einer** Datei.

`<script setup>` ist die kurze Form der Composition API. Der Code darin läuft einmal, wenn
die Komponente erzeugt wird. Alles, was du dort auf oberster Ebene deklarierst, ist im
Template sichtbar — kein `return`, kein `this`.

`<style scoped>` begrenzt die Stile auf diese Komponente. Vue hängt dazu ein eindeutiges
Attribut an die Elemente. (In diesem Projekt nutzen wir überwiegend Tailwind statt `scoped`,
siehe [Styling mit Tailwind](12-styling-tailwind.md).)

## `ref` — veränderlicher Zustand

<!-- example -->
```ts
const counter = ref(0)
counter.value += 1          // im Skript: .value
```

<!-- example -->
```vue
<p>{{ counter }}</p>        <!-- im Template: ohne .value -->
```

`ref` verpackt einen Wert in ein Objekt mit dem Feld `.value`. Nur so kann Vue mitbekommen,
dass du ihn liest oder schreibst — eine einfache Variable ließe sich nicht überwachen.

> **Stolperfalle Nummer eins bei Vue:** `.value` im Skript vergessen. `counter += 1` ist ein
> Typfehler, `if (counter)` dagegen ist immer wahr (ein Objekt ist truthy) und läuft still
> falsch. Im **Template** entpackt Vue automatisch — dort wäre `counter.value` falsch.

### `ref` oder `reactive`?

<!-- example -->
```ts
const a = ref({ name: 'Weber' })      // a.value.name
const b = reactive({ name: 'Weber' }) // b.name
```

**Nimm `ref`.** Immer. `reactive` funktioniert nur mit Objekten, verliert seine Reaktivität
beim Destrukturieren und lässt sich nicht als Ganzes ersetzen (`b = {...}` bricht die
Verbindung). Ein `ref` kann alles enthalten und ist als Ganzes austauschbar. Die einheitliche
Regel „alles ist ein `ref`, im Skript mit `.value`" erspart dir eine ganze Fehlerklasse.

## `computed` — abgeleiteter Zustand

<!-- example -->
```ts
const grades = ref<Grade[]>([1, 2, 3])
const average = computed(() => grades.value.reduce((a, b) => a + b, 0) / grades.value.length)
```

Ein `computed` ist **schreibgeschützt**, wird **zwischengespeichert** und rechnet nur neu,
wenn sich eine seiner Quellen ändert.

Faustregel: **Ist ein Wert aus anderem Zustand ableitbar, dann leite ihn ab.** Ihn zusätzlich
in einem eigenen `ref` zu halten und von Hand aktuell zu halten, ist die zweite große
Fehlerquelle in Vue-Apps.

<!-- example -->
```ts
// Falsch: zwei Quellen der Wahrheit
const grades = ref([1, 2])
const count = ref(2)      // muss überall mitgepflegt werden

// Richtig
const count = computed(() => grades.value.length)
```

Rechnung im Template? Nur für Triviales. `{{ a + b }}` ist in Ordnung, alles Größere gehört in
ein `computed` — im Template liefe es bei **jedem** Rendern erneut.

## `watch` — auf Änderungen reagieren

`computed` ist für *Werte*. `watch` ist für *Nebenwirkungen*: etwas speichern, etwas neu
laden, etwas zurücksetzen.

<!-- example -->
```ts
watch(searchText, (next, previous) => { ... })

// Auf einen abgeleiteten Wert: als Getter-Funktion
watch(() => props.subjectId, load, { immediate: true })

// Mehrere Quellen
watch([a, b], ([nextA, nextB]) => { ... })

// Verschachtelte Änderungen mitbekommen
watch(gradeBook, save, { deep: true })
```

Die Optionen, die du brauchen wirst:

- **`immediate: true`** — einmal sofort ausführen, nicht erst bei der nächsten Änderung.
- **`deep: true`** — auch Änderungen *innerhalb* eines Objekts melden. Ohne das feuert der
  Watcher nur, wenn die ganze Referenz ersetzt wird.

> **Stolperfalle:** `watch(props.subjectId, ...)` funktioniert nicht. Du übergibst damit den
> aktuellen *Wert*, nicht die Quelle. Es muss `watch(() => props.subjectId, ...)` heißen — ein
> Getter, den Vue erneut auswerten kann.

`watchEffect(fn)` sammelt seine Abhängigkeiten automatisch aus dem, was `fn` liest. Bequem,
aber weniger explizit; für den Anfang ist `watch` die bessere Wahl.

## Template-Syntax

<!-- example -->
```vue
{{ expression }}                        <!-- Text -->
<img :src="path" :alt="description">    <!-- Attribut binden (v-bind) -->
<button @click="increment">             <!-- Ereignis (v-on) -->
<input v-model="text">                  <!-- Zwei-Wege-Bindung -->
```

`:` ist die Kurzform von `v-bind:`, `@` die von `v-on:`.

### Bedingungen

<!-- example -->
```vue
<p v-if="isLoading">Loading …</p>
<p v-else-if="error">{{ error }}</p>
<p v-else>Done</p>

<p v-show="visible">always in the DOM, only hidden via CSS</p>
```

`v-if` erzeugt und entfernt Elemente wirklich. `v-show` schaltet nur `display`. Wechselt etwas
häufig, ist `v-show` günstiger; sonst `v-if`.

### Listen

<!-- example -->
```vue
<li v-for="subject in subjects" :key="subject.id">{{ subject.name }}</li>
<li v-for="(subject, index) in subjects" :key="subject.id">{{ index }}: {{ subject.name }}</li>
<li v-for="(value, key) in object" :key="key">…</li>
```

**`:key` ist Pflicht** und muss stabil und eindeutig sein. Nimm die ID, nicht den Index —
sonst ordnet Vue beim Einfügen oder Löschen die falschen DOM-Knoten zu, und Eingabefelder
behalten Werte der falschen Zeile. Genau das würdest du in der Notentabelle sofort merken.

`v-if` und `v-for` nie am selben Element. Filtere stattdessen im `computed`:

<!-- example -->
```ts
const open = computed(() => subjects.value.filter((s) => !s.done))
```

### Klassen und Stile

<!-- example -->
```vue
<div :class="['always', active && 'active', error ? 'red' : 'grey']">
<div :class="{ active: isActive, error: hasError }">
<div :style="{ height: `${percent}%` }">
```

Ein Inline-`:style` ist dann richtig, wenn der Wert **berechnet** ist (eine Balkenhöhe). Für
alles andere: Klassen.

### Ereignis-Modifikatoren

<!-- example -->
```vue
<form @submit.prevent="submit">     <!-- kein event.preventDefault() nötig -->
<div @click.stop="…">               <!-- stopPropagation -->
<input @keyup.enter="…">
```

## Lifecycle

Eine Komponente durchläuft eine feste Abfolge, und du kannst dich einklinken:

| Moment | Was existiert | Hook |
| --- | --- | --- |
| `<script setup>` läuft | Props, deine Refs — **noch kein DOM** | (der Code selbst) |
| das erste Rendern steht in der Seite | das DOM, Template-Refs | `onMounted` |
| reaktive Daten geändert, DOM aktualisiert | das neue DOM | `onUpdated` (selten nötig) |
| die Komponente wird entfernt | alles, ein letztes Mal | `onUnmounted` |

<!-- example -->
```ts
import { onMounted, onUnmounted } from 'vue'

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') close()
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
```

Drei Faustregeln:

- **Code, der das DOM nicht braucht, steht direkt in `<script setup>`**, nicht in `onMounted`.
  Startwerte, `computed`, `watch` — all das gehört auf die oberste Ebene.
- **Was du selbst registrierst, meldest du selbst ab.** Timer, `addEventListener` auf `window`
  oder `document`, ein `ResizeObserver`: Jedes braucht sein Gegenstück in `onUnmounted`, sonst
  läuft es weiter, nachdem die Komponente weg ist — ein Leck, und oft ein Bug, weil der Handler
  State anfasst, den niemand mehr anzeigt. `watch`, `watchEffect` und `computed` räumen sich
  selbst auf.
- **Hooks werden synchron beim Setup aufgerufen**, nicht in einem `if`, einem `setTimeout` oder
  nach einem `await`. Vue ordnet sie der Komponente zu, die *gerade jetzt* aufgesetzt wird.

## Asynchrone Daten

Das Gradebook hat kein Backend, also wartet es nie auf Daten. Die meisten echten Apps tun das.
Das Muster ist immer dasselbe: drei Stücke State, und das Template zeigt eines davon.

<!-- example -->
```ts
import { onMounted, ref } from 'vue'

const subjects = ref<Subject[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    const response = await fetch('/api/subjects')
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    subjects.value = await response.json()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    loading.value = false
  }
})
```

<!-- example -->
```vue
<p v-if="loading">Loading …</p>
<p v-else-if="error" role="alert">Couldn't load: {{ error }}</p>
<EmptyState v-else-if="subjects.length === 0" title="No subjects" />
<ul v-else>…</ul>
```

- **Vier Zustände, nicht zwei.** Laden, Fehler, leer und Daten. Den leeren Fall vergisst man —
  und dann zeigt die Seite einen Tabellenkopf ohne etwas darunter.
- **`fetch` wirft nicht bei 404 oder 500.** Nur Netzwerkfehler lehnen ab. `response.ok` zu
  prüfen ist deine Aufgabe.
- **Daten, die von einem Prop oder Routenparameter abhängen,** gehören in einen `watch` mit
  `{ immediate: true }` statt in `onMounted` — sonst wird beim Navigieren von `/subjects/a`
  nach `/subjects/b` die Komponente weiterverwendet, und nichts lädt neu.
- **`await` auf oberster Ebene von `<script setup>`** geht auch, macht die Komponente aber
  *asynchron*: Sie rendert dann nur innerhalb einer `<Suspense>`-Grenze. Für eine erste App ist
  der explizite `loading`-Ref leichter nachzuvollziehen.

Brauchen mehrere Komponenten dieselben Daten, zieht der Fetch in eine Action eines Pinia-Stores
oder in ein Composable — die drei Refs ziehen mit.

**Symptome und Ursachen:** [Fehlerbilder → Vue-Reaktivität und Templates](../lookup/troubleshooting.md#vue-reaktivität-und-templates)

## In der Referenz

- `reference/src/components/GradeInput.vue` — `ref` plus zwei `watch` in beide Richtungen
- `reference/src/composables/useGradeStats.ts` — mehrere `computed` gebündelt
- `reference/src/views/lecturer/GradeEntryView.vue` — `watch` mit `immediate` auf einem Route-Parameter
