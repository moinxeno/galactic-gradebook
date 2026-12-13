# Lektion 2 — Funktionen und async

Du reichst Funktionen herum, begegnest `this` dort, wo es beißt, und lässt asynchrone Arbeit
parallel laufen.

Dazu lesen: [Funktionen, Module, async](../concepts/02-js-advanced.md). Zum Nachschlagen:
[Spickzettel → Funktionen und async](../lookup/cheatsheet.md#funktionen-und-async).

## Start

In `tutorial/playground/` ([Einrichtung](README.md#einmal-einrichten)):

```bash
npm run test:watch -- 03 04
```

## 1. Funktionen als Werte, Closures, `this`

Öffne `exercises/03-arrow-this.ts`.

- `makeDoubler` gibt eine Funktion zurück. `counter` gibt eine zurück, die sich zwischen den
  Aufrufen eine Zahl merkt: dieses Gedächtnis ist eine Closure.
- Bei der Klasse `Course` geht es um `this`. Eine als Wert weitergereichte Methode verliert es; eine
  Arrow-Funktion behält das `this` der Stelle, an der sie geschrieben wurde.

## 2. Promises

Öffne `exercises/04-async.ts`.

- `wait` macht aus `setTimeout` ein Promise; `later` baut mit `await` darauf auf.
- `loadAll` hat einen Test, der die Zeit misst. Mit `await` in einer Schleife bleibt er rot, weil
  die Anfragen dann nacheinander laufen. Starte alle, dann warte mit `Promise.all`.
- `loadAllTolerant` muss einen einzelnen Fehlschlag überleben: sieh dir `Promise.allSettled` an.
- `withRetry` ist die eine Stelle in dieser Datei, an der du eine Schleife mit `await`
  willst: die Versuche müssen nacheinander passieren.

## Prüfen

- [ ] `npm test -- 03 04` ist grün
- [ ] Du kannst erklären, warum `[1].map(this.format)` scheitert
- [ ] Du kannst den Unterschied zwischen `Promise.all` und `Promise.allSettled` nennen
- [ ] Du weißt, warum `await` in einer Schleife meist ein Fehler ist, und wann nicht

Weiter: [Generics](03-generics.md).
