# Lektion 2 — Funktionen und async

Du reichst Funktionen herum, begegnest `this` dort, wo es beißt, und lässt asynchrone Arbeit
parallel laufen.

Dazu lesen: [Funktionen, Module, async](../konzepte/02-js-fortgeschritten.md).

## Start

In `tutorial/playground/` ([Einrichtung](README.md#einmal-einrichten)):

```bash
npm run test:watch -- 03 04
```

## 1. Funktionen als Werte, Closures, `this`

Öffne `uebungen/03-arrow-this.ts`.

- `machVerdoppler` gibt eine Funktion zurück. `zaehler` gibt eine zurück, die sich zwischen den
  Aufrufen eine Zahl merkt: dieses Gedächtnis ist eine Closure.
- Bei der Klasse `Kurs` geht es um `this`. Eine als Wert weitergereichte Methode verliert es; eine
  Arrow-Funktion behält das `this` der Stelle, an der sie geschrieben wurde.

## 2. Promises

Öffne `uebungen/04-async.ts`.

- `warte` macht aus `setTimeout` ein Promise; `spaeter` baut mit `await` darauf auf.
- `ladeAlle` hat einen Test, der die Zeit misst. Mit `await` in einer Schleife bleibt er rot, weil
  die Anfragen dann nacheinander laufen. Starte alle, dann warte mit `Promise.all`.
- `ladeAlleTolerant` muss einen einzelnen Fehlschlag überleben: sieh dir `Promise.allSettled` an.
- `mitWiederholung` ist die eine Stelle in dieser Datei, an der du eine Schleife mit `await`
  willst: die Versuche müssen nacheinander passieren.

## Prüfen

- [ ] `npm test -- 03 04` ist grün
- [ ] Du kannst erklären, warum `[1].map(this.format)` scheitert
- [ ] Du kannst den Unterschied zwischen `Promise.all` und `Promise.allSettled` nennen
- [ ] Du weißt, warum `await` in einer Schleife meist ein Fehler ist, und wann nicht

Weiter: [Generics](03-generics.md).
