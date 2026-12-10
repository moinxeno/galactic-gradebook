# 02 — Funktionen, Module, async

Diese Seite erklärt Arrow-Funktionen und `this`, ES-Module und wie Promises und
`async`/`await` funktionieren. Zum Üben gibt es eine
[Lektion mit Aufgaben](../fundamentals/02-functions-and-async.md).

## Funktionen sind Werte

<!-- example -->
```js
function named(x) { return x * 2 }          // Deklaration
const asValue = function (x) { return x * 2 }  // Ausdruck
const arrow = (x) => x * 2                  // Arrow-Funktion
```

Funktionen kannst du in Variablen legen, herumreichen und zurückgeben. Das brauchst du
ständig — jedes `map(...)` bekommt eine Funktion als Argument.

### Arrow-Funktionen im Detail

<!-- example -->
```js
(x) => x * 2                    // ein Ausdruck: implizites return
(x) => { return x * 2 }         // Block: return nötig
() => 42                        // ohne Parameter
(a, b) => a + b
(x) => ({ value: x })           // Objekt zurückgeben: Klammern drumherum!
```

> **Stolperfalle:** `(x) => { value: x }` gibt `undefined` zurück. Die geschweifte Klammer
> wird als Funktionsrumpf gelesen, nicht als Objekt. Deshalb `({ ... })`.

### `this` — der Unterschied, auf den es ankommt

In JavaScript bekommt eine klassische Funktion ihr `this` **beim Aufruf** zugewiesen, nicht
beim Schreiben. Wer sie aufruft, bestimmt, was `this` ist.

<!-- example -->
```js
class Course {
  constructor(name) { this.name = name }

  broken() {
    return [1].map(this.format)           // ← Methode als WERT übergeben
  }
  correct() {
    return [1].map(() => this.format())
  }
  format() {
    return `Course: ${this.name}`
  }
}
```

In `broken()` wird `format` von seinem Objekt getrennt. `map` ruft sie ohne Empfänger
auf, `this` ist `undefined`, und `this.name` wirft.

**Eine Arrow-Funktion hat kein eigenes `this`.** Sie benutzt das `this` der Stelle, an der sie
*geschrieben* steht. Deshalb funktioniert `correct()`.

> **Anders als du es kennst**
> In Python ist `self` ein normaler Parameter und wird bei `obj.method` fest gebunden — eine
> herausgezogene Methode funktioniert dort weiter. In JavaScript nicht. Die Alternative zur
> Arrow-Funktion ist `this.format.bind(this)`.

**Praktische Regel:** Nimm Arrow-Funktionen für Callbacks. Nimm klassische Funktionen für
Deklarationen auf oberster Ebene und für Methoden in Klassen. In Vue mit `<script setup>`
kommst du mit `this` fast nie in Berührung — genau deshalb wird es gerne empfohlen.

### Closures

<!-- example -->
```js
function counter(start) {
  let value = start
  return () => {
    value += 1
    return value
  }
}
const next = counter(10)
next()   // 11
next()   // 12
```

`value` lebt weiter, obwohl `counter` längst zurückgekehrt ist. Die zurückgegebene Funktion
hält die Variable am Leben. Jeder Aufruf von `counter(...)` erzeugt einen **eigenen** Stand.

Das ist keine Kuriosität — es ist genau das Prinzip, auf dem Composables in
[Composables](09-composables.md) beruhen.

### Standardwerte und Rest

<!-- example -->
```js
function greet(name, greeting = 'Hello') { ... }
function sum(...numbers) { return numbers.reduce((a, b) => a + b, 0) }
```

Der Standardwert greift bei `undefined`, **nicht** bei `null`.

## Module

Jede Datei ist ein eigener Namensraum. Nichts ist global.

<!-- example -->
```js
// grades.js
export function average(grades) { ... }       // benannter Export
export const MAX = 5
export default class Registry { ... }         // Standard-Export, höchstens einer
```

<!-- example -->
```js
// woanders.js
import Registry, { average, MAX } from './grades.js'
import { average as mean } from './grades.js'
import * as grades from './grades.js'
import type { Grade } from './types.js'       // nur der Typ, verschwindet beim Bauen
```

Konventionen in diesem Projekt:

- **Benannte Exporte bevorzugen.** Beim Standard-Export darf jede importierende Datei einen
  anderen Namen wählen — das erschwert die Suche. Ausnahme: `.vue`-Dateien exportieren die
  Komponente per Standard, das gibt Vue so vor.
- `@/` ist ein Alias für `src/`, eingerichtet in `vite.config.ts` und `tsconfig.app.json`.
  `import { average } from '@/lib/grades'` funktioniert damit aus jeder Tiefe gleich.

> **Anders als du es kennst**
> Importe werden **hochgezogen** und laufen, bevor irgendein Code der Datei ausgeführt wird.
> Ein Import mitten im Code ist keine bedingte Ausführung. Willst du wirklich bedingt oder
> verzögert laden, brauchst du `await import('./module.js')` — genau das macht der Router beim
> Lazy Loading von Views.

## Asynchron

Der wichtigste Satz zuerst: **JavaScript hat einen Thread.** Es gibt kein Blockieren. Was
dauert (Netzwerk, Timer, Dateien), wird angestoßen; dein Code läuft weiter, und wenn das
Ergebnis da ist, kommt eine Rückmeldung.

### Promise

Ein `Promise` ist die Zusage auf ein späteres Ergebnis. Drei Zustände: *pending*,
*fulfilled*, *rejected*.

<!-- example -->
```js
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
```

### `async` / `await`

<!-- example -->
```js
async function load(id) {
  const response = await fetch(`/api/items/${id}`)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return await response.json()
}
```

- `async` vor einer Funktion heißt: sie gibt **immer** ein Promise zurück.
- `await` wartet auf ein Promise. Es blockiert nicht den Thread — es setzt die Funktion an
  dieser Stelle aus und macht später weiter.
- Ein `throw` in einer `async`-Funktion wird zu einem abgelehnten Promise.

> **Anders als du es kennst**
> `await` ist nicht `sleep`. Während gewartet wird, laufen andere Dinge weiter — Klicks,
> Timer, andere Anfragen. Deshalb kann sich der Zustand deiner Anwendung über ein `await`
> hinweg geändert haben. Prüfe nach einem `await` nach, was du vorher gelesen hast.

### Parallel statt nacheinander

Der häufigste Performance-Fehler:

<!-- example -->
```js
// LANGSAM: jede Anfrage wartet auf die vorige
for (const id of ids) {
  results.push(await load(id))
}

// SCHNELL: alle starten sofort
const results = await Promise.all(ids.map((id) => load(id)))
```

`ids.map(id => load(id))` startet alle Aufrufe **sofort** und liefert ein Array von
Promises. `Promise.all` wartet dann auf alle gleichzeitig und behält die Reihenfolge der
Eingabe bei — nicht die der Fertigstellung.

| | Verhalten |
| --- | --- |
| `Promise.all` | wirft, sobald **eines** ablehnt |
| `Promise.allSettled` | wartet auf alle, wirft nie, meldet je Eintrag `fulfilled`/`rejected` |
| `Promise.race` | das erste Ergebnis gewinnt — brauchbar für Timeouts |
| `Promise.any` | das erste **erfolgreiche** gewinnt |

### Fehlerbehandlung

<!-- example -->
```js
try {
  const data = await load(id)
} catch (error) {
  // error ist `unknown` — in TypeScript musst du das eingrenzen
  const text = error instanceof Error ? error.message : String(error)
} finally {
  isLoading.value = false
}
```

> **Stolperfalle:** Ein Promise ohne `await` und ohne `.catch()` schlägt still fehl
> („unhandled rejection“). Rufst du eine `async`-Funktion auf, ohne auf sie zu warten,
> hänge mindestens ein `.catch()` an.

**Symptome und Ursachen:** [Fehlerbilder → JavaScript](../lookup/troubleshooting.md#javascript)

## In der Referenz

- `reference/src/composables/useLocalStorage.ts` — Closure über `key` und `fallback`
- Eine Service-Ebene für Netzwerkzugriffe gibt es in der Referenz nicht — die App holt keine
  Daten über das Netz. `async` brauchst du trotzdem, sobald du in
  [Build und Deployment](14-build-deployment.md) über ein echtes Backend nachdenkst.
