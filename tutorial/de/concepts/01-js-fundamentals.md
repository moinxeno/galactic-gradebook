# 01 — JavaScript-Grundlagen

Diese Seite handelt von den Stellen, an denen JavaScript sich anders verhält, als du es
erwartest, und von der Arbeit mit Arrays über Methoden statt über Schleifen. Sie erklärt keine
Grundlagen des Programmierens, sondern **Unterschiede**. Zum Üben gibt es eine
[Lektion mit Aufgaben](../fundamentals/01-arrays-and-objects.md).

## Variablen: `const` als Normalfall

<!-- example -->
```js
const name = 'Weber'     // Bindung kann nicht neu zugewiesen werden
let counter = 0          // kann neu zugewiesen werden
counter += 1
```

`var` gibt es noch, hat aber eine andere Gültigkeitsregel und wird heute nicht mehr benutzt.
Schreib `const`, bis der Compiler sich beschwert.

> **Anders als du es kennst**
> `const` heißt **nicht** unveränderlich. Es heißt: die Variable zeigt weiter auf dasselbe
> Objekt. Das Objekt selbst darf sich ändern.
> <!-- example -->
> ```js
> const noten = [1, 2]
> noten.push(3)      // erlaubt, noten ist jetzt [1,2,3]
> noten = []         // Fehler: Assignment to constant variable
> ```

## `undefined` und `null` sind zwei verschiedene Dinge

| Wert | Bedeutung |
| --- | --- |
| `undefined` | „hier war nie etwas“ — nicht gesetzte Variable, fehlendes Feld, fehlendes Argument |
| `null` | „hier ist absichtlich nichts“ — das setzt *dein* Code |

In diesem Projekt ist das eine Entwurfsentscheidung: eine nicht vergebene Note ist `null`
(bewusst leer), nicht `undefined` (Schlüssel fehlt) und schon gar nicht `0` (damit könnte man
versehentlich rechnen).

## Gleichheit: immer `===`

<!-- example -->
```js
1 == '1'        // true   — konvertiert vorher
1 === '1'       // false  — vergleicht auch den Typ
null == undefined   // true
null === undefined  // false
```

**Nimm immer `===`.** Die einzige verbreitete Ausnahme ist `x == null`, was genau
„`null` oder `undefined`“ prüft — aber selbst da ist `x === null || x === undefined`
deutlicher.

## Truthiness

`if (value)` behandelt diese Werte als falsch: `false`, `0`, `-0`, `''`, `null`, `undefined`,
`NaN`. Alles andere ist wahr — auch `[]` und `{}`.

<!-- example -->
```js
if ([]) console.log('runs')    // läuft! Ein leeres Array ist truthy.
```

> **Anders als du es kennst**
> In Python sind leere Listen und leere Dicts falsch. In JavaScript **nicht**. Prüfe die
> Länge: `if (grades.length > 0)`.

Daraus folgt der wichtigste Operator-Unterschied überhaupt:

<!-- example -->
```js
const display = value || 'unknown'    // greift auch bei 0 und ''  ← meist ein Bug
const display = value ?? 'unknown'    // greift NUR bei null/undefined  ← meist gemeint
```

`??` heißt Nullish Coalescing. Bei Noten ist der Unterschied echter Schaden: `grade || '–'`
würde eine `0` verschlucken, und selbst wenn 0 keine gültige Note ist — die Angewohnheit
bringt dich anderswo um.

## Objekte und Arrays sind Referenzen

Das ist der Punkt, an dem die meisten Fehler entstehen.

<!-- example -->
```js
const a = { name: 'Weber' }
const b = a
b.name = 'Müller'
console.log(a.name)   // 'Müller' — a und b sind dasselbe Objekt
```

Kopieren geht mit **Spread**:

<!-- example -->
```js
const copy = { ...a }               // flache Kopie
const changed = { ...a, name: 'X' }     // Kopie mit einem geänderten Feld
const arrayCopy = [...grades]
```

> **Anders als du es kennst**
> `{ ...a }` ist **flach**. Verschachtelte Objekte werden weiterhin geteilt:
> <!-- example -->
> ```js
> const fach = { name: 'DB', dozent: { name: 'Weber' } }
> const kopie = { ...fach }
> kopie.dozent.name = 'X'
> fach.dozent.name   // 'X' — dieselbe Referenz
> ```
> Für tiefe Kopien: `structuredClone(subject)`.

Das `{ ...old, field: new }`-Muster wirst du ständig sehen. Vue und Pinia erkennen Änderungen
zuverlässiger, wenn du ein neues Objekt zuweist, statt in einem bestehenden herumzuschreiben.

## Destructuring

<!-- example -->
```js
const { name, ects } = subject           // zwei Felder herausziehen
const { name, ...rest } = subject        // name einzeln, Rest als Objekt
const { lecturer = 'vacant' } = subject  // Standardwert, wenn undefined
const [first, second] = grades           // aus Arrays, nach Position
const { lecturer: responsible } = subject // beim Herausziehen umbenennen
```

Genauso in Parameterlisten:

<!-- example -->
```js
function display({ name, ects }) {
  return `${name} (${ects} ECTS)`
}
```

> **Merke dir das jetzt schon:** Aus einem Pinia-Store darfst du **nicht** so destrukturieren
> — dabei geht die Reaktivität verloren. Dafür gibt es `storeToRefs`, siehe
> [Pinia](08-pinia.md).

## Optionales Verketten

<!-- example -->
```js
subject.lecturer?.email     // undefined statt Absturz, wenn lecturer fehlt
subject.lecturer?.email ?? null // und ein sauberer Ersatzwert
list?.[0]                   // auch für Indizes
callback?.()                // und für Funktionen
```

## Arrays: Methoden statt Schleifen

Das ist die eigentliche Umstellung. In Vue-Templates und in `computed` schreibst du fast
ausschließlich so:

<!-- example -->
```js
grades.map(n => n * 2)                // umformen        -> neues Array
grades.filter(n => n <= 3)            // aussieben       -> neues Array
grades.find(n => n === 5)             // erstes Treffer  -> Element oder undefined
grades.findIndex(n => n === 5)        // Position        -> Index oder -1
grades.some(n => n === 5)             // gibt es eins?   -> boolean
grades.every(n => n <= 4)             // gilt für alle?  -> boolean
grades.includes(5)                    // enthalten?      -> boolean
grades.reduce((sum, n) => sum + n, 0) // zu einem Wert zusammenfalten
students.flatMap(s => s.grades)       // map + eine Ebene abflachen
grades.at(-1)                         // letztes Element
```

Zu `reduce`: der zweite Parameter ist der **Startwert**. Ohne ihn wirft `reduce` bei einem
leeren Array. Schreib ihn immer hin.

<!-- example -->
```js
// Verteilung zählen — Startwert ist ein vollständiges Objekt,
// damit hinterher keine Schlüssel fehlen.
grades.reduce((acc, grade) => {
  acc[grade] += 1
  return acc
}, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 })
```

### `sort` verändert das Original

<!-- example -->
```js
const sorted = [...all].sort((a, b) => a.value - b.value)
```

> **Anders als du es kennst**
> `sort()` sortiert **an Ort und Stelle** und gibt dasselbe Array zurück. Ohne `[...all]`
> hast du nebenbei die Eingabe umsortiert — in einem Vue-`computed` sortierst du damit den
> Store um, und die Anzeige beginnt zu flackern.
>
> Und: `sort()` ohne Vergleichsfunktion sortiert **als Text**. `[10, 9, 100].sort()` ergibt
> `[10, 100, 9]`. Für Zahlen `(a, b) => a - b`, für deutsche Texte
> `(a, b) => a.localeCompare(b, 'de')` — nur das sortiert Umlaute richtig ein.

## Objekte als Nachschlagewerk

<!-- example -->
```js
Object.keys(obj)      // ['id', 'name']
Object.values(obj)
Object.entries(obj)   // [['id','f01'], ['name','DB']]
Object.fromEntries(pairs)   // zurück zum Objekt
Object.hasOwn(obj, 'id')
```

`Object.fromEntries(list.map(x => [x.id, x]))` ist das Standardmuster, um aus einer Liste
einen Index zu bauen — das brauchst du beim [Domänenmodell](06-domain-model.md) wieder.

> **Anders als du es kennst**
> Objektschlüssel sind **immer Strings** (oder Symbole). `obj[1]` und `obj['1']` sind
> derselbe Eintrag. Brauchst du echte Schlüssel beliebigen Typs, nimm `Map`.

## Template-Literale

<!-- example -->
```js
`Hello ${firstName}, you have ${grades.length} assessments`
```

Backticks, mehrzeilig erlaubt, `${...}` wertet aus. Nutze sie statt String-Verkettung.

**Symptome und Ursachen:** [Fehlerbilder → JavaScript](../lookup/troubleshooting.md#javascript)

## In der Referenz

- `reference/src/lib/grades.ts` — `average`, `distribution`, `passRate` benutzen genau diese Methoden
- `reference/src/lib/collection.ts` — `sortBy` mit `[...this.#items].sort(...)` und `localeCompare`
