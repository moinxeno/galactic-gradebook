# Lektion 3 — Generics

Du schreibst Funktionen und eine Klasse, die mit vielen Typen arbeiten und trotzdem wissen,
welchen sie gerade haben.

Dazu lesen: [TypeScript](../concepts/03-typescript.md). Zum Nachschlagen:
[Spickzettel → TypeScript](../lookup/cheatsheet.md#typescript).

## Start

In `tutorial/playground/` ([Einrichtung](README.md#einmal-einrichten)):

```bash
npm run test:watch -- 05
```

Die Tests prüfen keine Typen. Lass deshalb zusätzlich die Typprüfung laufen, wenn du eine Funktion
fertig hast:

```bash
npm run type-check
```

## 1. Generische Funktionen

Öffne `exercises/05-generics.ts`.

- `first<T>` liefert, was die Liste enthält: bei Strings `string | undefined`.
- `groupBy` hat zwei Typparameter. Die Einschränkung am zweiten sagt, was ein Schlüssel sein darf.
- `onlyFields` benutzt `K extends keyof T`, damit ein vertippter Feldname ein Compile-Fehler ist.
  Probier es aus.

## 2. Eine generische Klasse

`Registry<T extends WithId>` ist die Klasse, die in der App als `Collection<T>` die Stammdaten hält;
hier baust du sie einmal selbst. Wegen der Einschränkung darfst du `entry.id` überhaupt lesen.

Zwei Gewohnheiten, die hier nichts verloren haben: `any` als schnelle Lösung (nimm `unknown` und
grenze ein) und `as`, wo ein Type Guard hingehört.

## Prüfen

- [ ] `npm test` ist für alle fünf Dateien grün, und `npm run type-check` läuft ohne Fehler durch
- [ ] Du kannst erklären, wozu `T extends WithId` nötig ist
- [ ] Du kannst erklären, warum eine Methode `map<R>` einen zweiten Typparameter braucht
- [ ] Du kannst den Unterschied zwischen `#field` und `private field` nennen
- [ ] Du weißt, wann `satisfies` besser ist als eine Typangabe mit `:`

Weiter: die [Build-Spur](../build/README.md).
