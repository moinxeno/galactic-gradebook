# 03 — TypeScript

Diese Seite erklärt, was TypeScript prüft und was nicht: Typen, Union- und Literal-Typen,
Narrowing und Generics. Zum Üben der Generics gibt es eine
[Lektion mit Aufgaben](../fundamentals/03-generics.md).

## Was TypeScript ist — und was nicht

TypeScript ist JavaScript plus Typannotationen. Der Compiler prüft sie und **wirft sie dann
weg**. Zur Laufzeit läuft reines JavaScript; es gibt keine Typprüfung zur Laufzeit.

> **Anders als du es kennst**
> Kein Laufzeitschutz. Kommt eine JSON-Antwort mit falscher Struktur an, merkt TypeScript
> nichts — dein `as Subject` ist nur ein Versprechen an den Compiler. Alles, was von außen
> hereinkommt (HTTP, `localStorage`, Formulare), musst du selbst prüfen. Genau dafür gibt es
> die Type Guards weiter unten.

## Grundtypen

<!-- example -->
```ts
const name: string = 'Weber'
const age: number = 42            // eine Zahlenart für alles
const active: boolean = true
const grades: number[] = [1, 2]
const pair: [string, number] = ['DB', 5]      // Tupel: feste Länge und Position
let unclear: unknown                          // sicher: erst prüfen, dann benutzen
let dangerous: any                            // schaltet die Prüfung ab — vermeiden
function doesNothing(): void {}
```

Meist brauchst du gar keine Annotation — TypeScript leitet ab:

<!-- example -->
```ts
const name = 'Weber'        // string
const grades = [1, 2, 3]    // number[]
```

Schreib Typen dort hin, wo sie eine **Zusage** sind: an Funktionssignaturen und
Datenstrukturen. Nicht an jede lokale Variable.

`any` schaltet jede Prüfung ab und breitet sich aus. `unknown` ist der ehrliche Typ für
„weiß ich nicht“: du musst erst eingrenzen, bevor du etwas damit tust.

## `interface` und `type`

<!-- example -->
```ts
interface Subject {
  id: string
  name: string
  ects: number
  lecturer?: string        // optional -> string | undefined
  readonly created: Date   // nur beim Anlegen setzbar
}

type SubjectId = string                 // Alias
type Identifier = string | number       // Union — das geht mit interface nicht
type WithTime = Subject & { asOf: Date } // Schnittmenge
```

Faustregel: `interface` für Objektformen, `type` für alles andere (Unions, Aliase,
Funktionstypen). `interface` lässt sich zusätzlich nachträglich erweitern — genau das nutzt
der Router in [Vue Router](07-router.md), um `meta` zu typisieren.

## Literal- und Union-Typen — das nützlichste Werkzeug

<!-- example -->
```ts
type Grade = 1 | 2 | 3 | 4 | 5
type Role = 'lecturer' | 'student'

const grade: Grade = 3   // ok
const grade: Grade = 6   // Fehler beim Kompilieren
```

Damit wandert der Wertebereich aus den `if`-Kaskaden ins Typsystem. Der Compiler weiß dann
auch, dass ein `switch` über `Role` alle Fälle abdeckt.

Brauchst du dieselbe Liste auch zur Laufzeit:

<!-- example -->
```ts
export const GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Grade[]
```

- `as const` macht daraus `readonly [1,2,3,4,5]` statt `number[]`.
- `satisfies` prüft gegen `readonly Grade[]`, **ohne** den engen Typ wegzuwerfen. Mit
  `const GRADES: readonly Grade[] = [...]` wäre er zu `Grade[]` verallgemeinert.

## `Record` und Index-Typen

<!-- example -->
```ts
type GradeBook = Record<string, Record<string, Grade | null>>
type Labels = Record<Grade, string>   // muss alle fünf Schlüssel haben
```

`Record<K, V>` ist ein Objekt mit Schlüsseln vom Typ `K` und Werten vom Typ `V`. Ist `K` eine
Union von Literalen, verlangt der Compiler **Vollständigkeit** — vergisst du die 4, meckert er.

## Narrowing: von breit zu eng

<!-- example -->
```ts
function display(value: string | number): string {
  if (typeof value === 'string') return value.toUpperCase() // hier: string
  return value.toFixed(1)                                  // hier: number
}
```

Der Compiler folgt deinem Kontrollfluss. Mittel dafür: `typeof`, `instanceof`, `in`,
Wahrheitsprüfungen und der Vergleich auf ein Literal.

### Discriminated Union

<!-- example -->
```ts
interface Student { role: 'student'; matriculation: string }
interface Lecturer { role: 'lecturer'; title: string }
type User = Student | Lecturer

if (user.role === 'student') {
  user.matriculation // TypeScript weiß: Student
}
```

Ein gemeinsames Feld mit Literaltypen genügt. Das ist das Rückgrat des Domänenmodells in
[Domänenmodell](06-domain-model.md).

### Type Guards — der Weg von außen nach innen

<!-- example -->
```ts
export function isGrade(value: unknown): value is Grade {
  return typeof value === 'number' && [1, 2, 3, 4, 5].includes(value as Grade)
}
```

`value is Grade` heißt: gibt diese Funktion `true` zurück, darf der Compiler `value` ab da als
`Grade` behandeln. Das ist der saubere Übergang von Laufzeitdaten (`localStorage`,
Formulareingabe) in einen engen Typ.

Und in `filter` derselbe Trick:

<!-- example -->
```ts
const given = grades.filter((n): n is Grade => n !== null)
// -> Grade[], nicht (Grade | null)[]
```

Ohne die Annotation bliebe der Typ breit, obwohl der Code schon richtig filtert.

## Generics

Ein Generic ist ein **Parameter für Typen**. Statt eine Funktion für jeden Typ zu
verdoppeln, lässt du den Typ offen.

<!-- example -->
```ts
function first<T>(values: readonly T[]): T | undefined {
  return values[0]
}

first(['a', 'b'])    // T = string, Ergebnis string | undefined
first([1, 2])        // T = number
```

Der Typ wird beim Aufruf abgeleitet. `first<string>([...])` geht auch, ist aber selten nötig.

Ohne Generic hättest du `any[]` genommen — und der Compiler könnte dir bei
`first(['a']).toUpperCase()` nicht mehr helfen.

### Constraints

<!-- example -->
```ts
interface WithId { id: string }

function get<T extends WithId>(list: readonly T[], id: string): T | undefined {
  return list.find((entry) => entry.id === id)        // entry.id ist erlaubt
}
```

`T extends WithId` heißt: T darf alles sein, **solange** es ein `id: string` hat. Genau das
erlaubt den Zugriff auf `entry.id`. Ohne die Constraint wüsste der Compiler nicht, dass es
das Feld gibt.

Mit zwei Parametern, die voneinander abhängen:

<!-- example -->
```ts
function onlyFields<T extends object, K extends keyof T>(obj: T, fields: readonly K[]): Pick<T, K>
```

`keyof T` ist die Union aller Feldnamen von T. Ein Tippfehler im Feldnamen ist damit ein
Compile-Fehler statt eines stillen `undefined`.

### Generische Klassen

<!-- example -->
```ts
export class Registry<T extends WithId> {
  readonly #entries: readonly T[]
  readonly #index: ReadonlyMap<string, T>

  constructor(entries: readonly T[]) {
    this.#entries = entries
    this.#index = new Map(entries.map((e) => [e.id, e]))
  }

  get(id: string): T | undefined {
    return this.#index.get(id)
  }

  // Ein ZWEITER Typparameter, nur auf der Methode. R hat mit T nichts zu tun.
  map<R>(fn: (entry: T) => R): R[] {
    return this.#entries.map(fn)
  }

  // Gibt eine neue Instanz zurück, nicht dieselbe verändert.
  filter(predicate: (e: T) => boolean): Registry<T> {
    return new Registry(this.#entries.filter(predicate))
  }
}

const subjects = new Registry<Subject>([...])
subjects.get('f01')?.name     // TypeScript weiß, dass hier ein Subject herauskommt
```

Zwei Details, die es wert sind:

- **`#entries` ist echt privat.** Das `#` ist JavaScript-Syntax und gilt auch zur Laufzeit.
  Das TypeScript-Schlüsselwort `private` kennt dagegen nur der Compiler; nach dem Bauen ist es
  weg und jeder kommt an das Feld.
- **`map` gibt bewusst ein Array zurück, kein `Registry`.** Das Ergebnis (z. B. Strings) hätte
  kein `id`-Feld mehr und würde die Constraint verletzen.

## Nützliche Utility-Typen

<!-- example -->
```ts
Partial<T>          // alle Felder optional
Required<T>
Readonly<T>
Pick<T, 'a' | 'b'>  // nur diese Felder
Omit<T, 'a'>        // alle außer diesen
Record<K, V>
ReturnType<typeof fn>
NonNullable<T>      // ohne null und undefined
```

## Zwei Einstellungen in diesem Projekt

<!-- from: tutorial/playground/tsconfig.json -->
```jsonc
"strict": true,                  // ohne das lohnt sich TypeScript kaum
"noUncheckedIndexedAccess": true // liste[0] ist T | undefined, nicht T
```

`noUncheckedIndexedAccess` nervt anfangs und rettet dich später. Es sagt die Wahrheit: ein
Index-Zugriff kann daneben greifen.

<!-- example -->
```ts
const firstGrade = grades[0] // Grade | undefined
if (firstGrade !== undefined) { ... }
const value = map[id] ?? null
```

Genau daran wirst du in [Entwürfe und abgeleiteter Zustand](10-drafts-and-derived-state.md) noch stolpern, wenn `v-model`
auf einem Index-Zugriff nicht typprüft.

## Umgang mit `as`

`value as Subject` schaltet die Prüfung aus. Manchmal nötig, oft ein Warnzeichen. Zwei
Alternativen, die fast immer besser sind: ein **Type Guard** (siehe oben) oder `satisfies`.

**Symptome und Ursachen:** [Fehlerbilder → npm, Vite und TypeScript](../lookup/troubleshooting.md#npm-vite-und-typescript)

## In der Referenz

- `reference/src/lib/collection.ts` — die generische Klasse
- `reference/src/types/domain.ts` — `Grade`, `GRADES` mit `as const satisfies`, `User` als
  Discriminated Union, die Type Guards `isStudent`/`isLecturer`
- `reference/src/lib/grades.ts` — `isGrade` als Type Guard, `filter((g): g is Grade => ...)`
