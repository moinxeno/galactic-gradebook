# Grundlagen — drei Lektionen ohne Vue

Kurze Lektionen zum Mitmachen für die Sprache, mit den Übungen in
[`tutorial/playground/`](../../playground/). Mach sie vor der [Build-Spur](../build/README.md),
wenn JavaScript oder TypeScript neu für dich sind. Wenn nicht, lass die Tests einmal laufen: was
rot bleibt, ist deine Leseliste.

| Lektion | Du übst | Zeit |
| --- | --- | --- |
| [1 — Arrays und Objekte](01-arrays-und-objekte.md) | Array-Methoden, Referenzen, Kopien, fehlende Werte | 2–3 h |
| [2 — Funktionen und async](02-funktionen-und-async.md) | Closures, `this`, Promises, `async`/`await` | 2–3 h |
| [3 — Generics](03-generics.md) | Typparameter, Constraints, eine generische Klasse | 2–3 h |

## Einmal einrichten

Dieses Repo im DevContainer öffnen, dann:

```bash
cd tutorial/playground
```

```bash
npm install
```

Jede Funktion in `uebungen/` beginnt mit `throw new Error('TODO: ...')`. Ersetze das durch deine
Lösung, bis die Tests grün werden.

| Befehl | Prüft |
| --- | --- |
| `npm test` | deinen Code in `uebungen/` |
| `npm run test:watch` | dasselbe, bei jedem Speichern neu |
| `npm run test:loesungen` | die Musterlösungen in `loesungen/` |
| `npm run type-check` | die Typen von allem |

Schau erst in `loesungen/`, wenn du selbst etwas versucht hast: Lesen fühlt sich nach Verstehen an,
ist es aber nicht.
