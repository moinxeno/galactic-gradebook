# 17 — Debugging

> **Zeit:** ca. 45 Minuten · lohnt sich in der ersten Woche, nicht erst nach dem ersten verlorenen Nachmittag

## Ziel

Wenn etwas nicht funktioniert, weißt du, wo du zuerst hinschaust: das Fehler-Overlay, die
Konsole, die Vue DevTools, ein Breakpoint. Du kannst eine Fehlermeldung von `vue-tsc` lesen, und
du hast aufgehört, durch Anstarren von Code zu debuggen.

---

## Die Reihenfolge, die Zeit spart

| Symptom | Zuerst hier schauen |
| --- | --- |
| Rotes Overlay über der Seite | das Overlay — es nennt Datei und Zeile |
| Leere Seite, kein Overlay | Browserkonsole (`Cmd+Option+I` → *Console*) |
| Seite rendert, aber ein Wert stimmt nicht | Vue DevTools → der State der Komponente |
| Wert stimmt in den DevTools, falsch auf dem Bildschirm | das Template — ein Tippfehler, ein fehlendes `.value` im Script |
| Ein Klick tut nichts | Konsole nach Fehlern, dann ein Breakpoint im Handler |
| Navigation landet woanders als erwartet | Vue DevTools → *Router*, dann ein Breakpoint im Guard |
| `npm run type-check` scheitert | der erste Fehler, nicht der letzte — spätere sind oft Folgefehler |

## Das Fehler-Overlay von Vite

Ein Syntaxfehler oder ein gescheiterter Import in einer `.vue`- oder `.ts`-Datei lässt Vite die
Seite mit einem roten Overlay verdecken: Meldung, Datei, Zeile und ein Codeausschnitt. Es
verschwindet von selbst, sobald du eine Korrektur speicherst. Typfehler tauchen dort **nicht**
auf — Vite entfernt Typen, ohne sie zu prüfen (siehe
[Projektanatomie](16-projektanatomie.md#was-vite-in-der-entwicklung-tut--und-im-build)).

## Browser-DevTools

### Konsole

`console.log` ist für einen schnellen Blick in Ordnung. Zwei Varianten sind nützlicher, als man
denkt:

<!-- example -->
```ts
console.log({ grades: grades.value, average: average.value })   // labels for free
console.table(rows)                                             // arrays of objects as a table
```

Ein geloggter `ref` oder ein reaktives Objekt zeigt einen `Proxy`. Klapp `[[Target]]` auf, oder
logge `toRaw(obj)` / eine Kopie `{ ...obj }`, um einen Schnappschuss statt des lebenden Objekts
zu sehen — die Konsole zeigt sonst den Wert in dem Moment, in dem du **aufklappst**, nicht den
beim Loggen.

Vues eigene Warnungen (`[Vue warn]: …`) erscheinen hier in Gelb, mit einem Komponenten-Trace
darunter. Lies sie: „Missing required prop", „Extraneous non-props attributes" und „Invalid prop
type" zeigen direkt auf den Fehler.

### Breakpoints in `.vue`-Dateien

Vite liefert Source Maps mit, deshalb zeigt der Tab *Sources* (Chrome) oder *Debugger* (Firefox)
deine `.vue`- und `.ts`-Dateien so, wie du sie geschrieben hast. `Cmd+P` und der Dateiname öffnen
eine. Klick auf eine Zeilennummer, um einen Breakpoint zu setzen, lös die Aktion aus, und du
kannst jede Variable im Gültigkeitsbereich ansehen und Zeile für Zeile weitergehen.

Schneller als Herumklicken: Schreib

<!-- example -->
```ts
function save() {
  debugger
  // …
}
```

und der Browser hält dort an, solange die DevTools offen sind. Lint-Regeln melden ein vergessenes
`debugger`, damit es nicht in einen Commit rutscht.

### Network und Application

- **Network** — jede Anfrage mit Status und Antwort. Diese App hat keine, aber an den
  Modul-Anfragen des Vite-Dev-Servers siehst du, dass `npm run dev` wirklich einzelne Dateien
  ausliefert.
- **Application → Local Storage** — was `useLocalStorage` geschrieben hat. Bearbeite oder lösch
  hier einen Schlüssel, um zu testen, was mit kaputten oder fehlenden Daten passiert.

## Vue DevTools

Kommen in [Kapitel 01](../build/01-erste-noten.md) als `vite-plugin-vue-devtools` dazu. Das
Vue-Logo unten auf der Seite öffnet sie.

| Tab | Zeigt |
| --- | --- |
| Components | den Komponentenbaum; wähl eine aus, um Props, `ref`s, `computed`s zu sehen — live und bearbeitbar |
| Pinia | State und Getter jedes Stores; State direkt bearbeiten (ab Kapitel 08) |
| Router | die aktuelle Route, Parameter, `meta` und die Routentabelle (ab Kapitel 06) |
| Timeline | Events, Store-Änderungen und Navigationen der Reihe nach |

Der Inspektor (das Fadenkreuz-Symbol) wählt eine Komponente per Klick auf der Seite — der
schnellste Weg herauszufinden, welche Datei was rendert.

Einen Wert in den DevTools zu ändern und zuzusehen, wie die Seite folgt, ist der beste Weg, ein
`computed` oder eine Template-Bedingung zu testen, ohne Code anzufassen.

## Fehler von `vue-tsc` lesen

```
src/views/student/DashboardView.vue:42:9 - error TS2322:
  Type 'string | undefined' is not assignable to type 'string'.
    Type 'undefined' is not assignable to type 'string'.
```

- **Datei, Zeile, Spalte** zuerst — in VS Code springst du mit `Cmd`-Klick dorthin.
- Die **erste Zeile** der Meldung ist die Behauptung, die eingerückten Zeilen sind die
  Begründung — lies sie von unten nach oben, wenn sie lang werden: Die unterste Zeile nennt den
  konkreten Widerspruch.
- Fehler in einem Template zeigen auf das Attribut oder die Interpolation, z. B.
  `:grade="row.grade"`.
- Eine Ursache erzeugt oft eine Kaskade. Behebe den ersten Fehler, lass es erneut laufen.

Der Editor zeigt dieselben Fehler beim Tippen, über die Vue-Extension (Volar). Sind sich Editor
und `npm run type-check` uneinig, starte den Vue Language Server neu (Befehlspalette → *Vue:
Restart Vue and TS servers*) — die Kommandozeile hat recht.

## Häufige Vue-Fehler und wie sie aussehen

| Was du siehst | Übliche Ursache |
| --- | --- |
| Ein Wert aktualisiert sich nie auf dem Bildschirm | reaktives Objekt oder Store ohne `storeToRefs` destrukturiert — du hältst eine Kopie |
| `[object Object]` oder `RefImpl` im Template | ein Ref in einem einfachen Objekt verschachtelt; Templates packen nur Refs auf oberster Ebene aus |
| `Cannot read properties of undefined` beim ersten Rendern | Daten noch nicht da — mit `v-if` oder einem Standardwert absichern |
| Listeneinträge tauschen ihre Eingabeinhalte | `:key="index"` an einer Liste, deren Reihenfolge sich ändert |
| Ein Watcher feuert einmal und nie wieder | er beobachtet einen Wert (`watch(count.value, …)`) statt einer Quelle (`watch(count, …)` oder `() => count.value`) |
| Komponente lädt nicht neu, wenn sich der Routenparameter ändert | dieselbe Instanz wird weiterverwendet — das Prop per `watch` beobachten, nicht in `onMounted` laden |

## Stolperfallen

| Symptom | Ursache |
| --- | --- |
| Breakpoints halten nicht | DevTools geschlossen, oder die Datei in *Sources* ist die gebündelte — öffne die `.vue`-Datei über `Cmd+P` |
| Das Vue-Logo erscheint nicht | `vueDevTools()` fehlt in `plugins`, oder du bist auf `npm run preview` — die DevTools laufen nur im Dev-Modus |
| Geloggtes Objekt zeigt einen anderen Wert als erwartet | die Konsole wertet beim Aufklappen aus — logge eine Kopie |
| Typfehler im Editor, `type-check` ist grün (oder umgekehrt) | veralteter Language Server — neu starten |

## Selbstcheck

- [ ] Du hast einen Breakpoint in einer `.vue`-Datei gesetzt und dich durch eine Funktion
      geschrittet
- [ ] Du hast einen `ref` in den Vue DevTools geändert und zugesehen, wie die Seite folgt
- [ ] Du findest in unter zehn Sekunden heraus, welche Komponente ein bestimmtes Element rendert
- [ ] Bei einem Fehler von `vue-tsc` kannst du sagen, welche Zeile der eigentliche Widerspruch ist

## In der Referenz

- `reference/vite.config.ts` — `vueDevTools()` in `plugins`
- `reference/.oxlintrc.json` — die Kategorie `correctness` enthält `no-debugger`
