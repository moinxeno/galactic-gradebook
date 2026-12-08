# Lektion 1 — Arrays und Objekte

Du arbeitest mit Listen über Methoden statt Schleifen und änderst Objekte, indem du sie kopierst.
Beides tut jedes `computed` und jedes Template der App.

Dazu lesen: [JavaScript-Grundlagen](../konzepte/01-js-grundlagen.md).

## Start

In `tutorial/playground/` ([Einrichtung](README.md#einmal-einrichten)):

```bash
npm run test:watch -- 01 02
```

Alles ist rot. Das ist der Ausgangspunkt.

## 1. Arrays

Öffne `uebungen/01-arrays.ts` und arbeite von oben nach unten. Eine Regel: **keine
`for`-Schleife**. Nicht aus Prinzip, sondern weil du in einem Vue-Template ohnehin nur die
Methoden benutzen kannst.

- Beginne mit `guteNoten` (`filter`) und `alsText` (`map`). Speichern und zusehen, wie zwei Tests
  grün werden.
- `summe` und `durchschnitt` brauchen `reduce`. Gib einen Startwert mit, und entscheide, was eine
  leere Liste liefern soll, bevor `NaN` für dich entscheidet.
- `nachDurchschnitt` hat einen Test, der prüft, dass die Eingabe unverändert bleibt. `sort` ändert
  das Array, auf dem es aufgerufen wird, also vorher kopieren.
- `alleNoten` ist ein Fall für `flatMap`, nicht für `map`.

## 2. Objekte

Öffne `uebungen/02-objects.ts`.

- `mitEcts` muss eine **Kopie** zurückgeben. Das erledigt die Spread-Syntax: `{ ...fach, ects }`.
- Bei `dozentName` und `dozentEmail` geht es um Werte, die fehlen können: `?.` und `??`. Nimm `??`
  statt `||`, damit `0` und `''` erhalten bleiben.
- `gleichInhaltlich`: `===` vergleicht Referenzen, nicht Inhalte.

## Prüfen

- [ ] `npm test -- 01 02` ist grün
- [ ] Du kannst erklären, warum `nachDurchschnitt` eine Kopie braucht
- [ ] Du kannst erklären, wann `??` und wann `||` richtig ist
- [ ] Du weißt, warum `{ ...subject }` ein verschachteltes Objekt wie `lecturer` nicht schützt
- [ ] Du weißt, warum `filter` das falsche Werkzeug ist, um ein einzelnes Element zu finden

Weiter: [Funktionen und async](02-funktionen-und-async.md).
