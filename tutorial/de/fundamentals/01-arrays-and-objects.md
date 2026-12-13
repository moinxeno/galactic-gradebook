# Lektion 1 — Arrays und Objekte

Du arbeitest mit Listen über Methoden statt Schleifen und änderst Objekte, indem du sie kopierst.
Beides tut jedes `computed` und jedes Template der App.

Dazu lesen: [JavaScript-Grundlagen](../concepts/01-js-fundamentals.md). Zum Nachschlagen:
[Spickzettel → Arrays](../lookup/cheatsheet.md#arrays) und
[Spickzettel → Objekte](../lookup/cheatsheet.md#objekte).

## Start

In `tutorial/playground/` ([Einrichtung](README.md#einmal-einrichten)):

```bash
npm run test:watch -- 01 02
```

Alles ist rot. Das ist der Ausgangspunkt.

## 1. Arrays

Öffne `exercises/01-arrays.ts` und arbeite von oben nach unten. Eine Regel: **keine
`for`-Schleife**. Nicht aus Prinzip, sondern weil du in einem Vue-Template ohnehin nur die
Methoden benutzen kannst.

- Beginne mit `goodGrades` (`filter`) und `asText` (`map`). Speichern und zusehen, wie zwei Tests
  grün werden.
- `sum` und `average` brauchen `reduce`. Gib einen Startwert mit, und entscheide, was eine
  leere Liste liefern soll, bevor `NaN` für dich entscheidet.
- `sortByAverage` hat einen Test, der prüft, dass die Eingabe unverändert bleibt. `sort` ändert
  das Array, auf dem es aufgerufen wird, also vorher kopieren.
- `allGrades` ist ein Fall für `flatMap`, nicht für `map`.

## 2. Objekte

Öffne `exercises/02-objects.ts`.

- `withEcts` muss eine **Kopie** zurückgeben. Das erledigt die Spread-Syntax: `{ ...subject, ects }`.
- Bei `lecturerName` und `lecturerEmail` geht es um Werte, die fehlen können: `?.` und `??`. Nimm `??`
  statt `||`, damit `0` und `''` erhalten bleiben.
- `sameContent`: `===` vergleicht Referenzen, nicht Inhalte.

## Prüfen

- [ ] `npm test -- 01 02` ist grün
- [ ] Du kannst erklären, warum `sortByAverage` eine Kopie braucht
- [ ] Du kannst erklären, wann `??` und wann `||` richtig ist
- [ ] Du weißt, warum `{ ...subject }` ein verschachteltes Objekt wie `lecturer` nicht schützt
- [ ] Du weißt, warum `filter` das falsche Werkzeug ist, um ein einzelnes Element zu finden

Weiter: [Funktionen und async](02-functions-and-async.md).
