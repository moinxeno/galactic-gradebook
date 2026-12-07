# Die Build-Spur — das Projekt in 22 Kapiteln

Die Seiten in [`konzepte/`](../konzepte/) sind nach **Themen** geschnitten: eine Seite, ein
Konzept. Das ist gut zum Lernen und gut zum Nachschlagen — aber es sagt dir nicht, in welcher
Reihenfolge du die App tatsächlich baust. Wer die
[Ansicht der Lehrenden](../konzepte/10-dozenten-view.md) aufschlägt, steht vor Draft-State,
Watchern, `isDirty` und einer Zugriffsprüfung auf einmal.

Die Kapitel hier machen das Gegenteil: sie schneiden **Arbeit** zu, nicht Themen. Jedes Kapitel
ist ein Stand, den du im Browser sehen kannst, und jedes lässt bewusst etwas vereinfacht, das
ein späteres aufräumt. Erst stehen die Noten hartcodiert in `App.vue`. Dann kommen sie aus einem
Seed. Dann aus einem Store. Dann überleben sie den Reload. Und ganz am Ende gibt es vier
Akademien statt einer.

## Wie du beide Spuren zusammen liest

```
Kapitel aufschlagen  →  „Was dazukommt" lesen  →  Konzeptseite lesen  →  bauen  →  Review
```

Das Kapitel sagt **was und in welcher Reihenfolge**. Die Konzeptseite erklärt **warum und wie**.
Beides brauchst du; keins von beidem ersetzt das andere.

## Snapshots: der Code nach jedem Kapitel

Zu jedem Kapitel gibt es ein vollständiges, lauffähiges Projekt in
[`steps/`](../../../steps/README.md): `steps/00-scaffold/` bis `steps/20-build-deployment/`,
und `reference/` ist der Stand nach Kapitel 21. Jedes Kapitel endet mit einem Abschnitt **Code
am Ende dieses Kapitels**, der jede neue oder geänderte Datei vollständig zeigt, dazu ein
`diff`-Befehl, mit dem du dein Projekt mit dem Snapshot vergleichst.

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/07-login-mock
```

Die Listings werden von `scripts/listings.mjs` aus den Snapshots erzeugt, sie können also nicht
auseinanderlaufen. Die Regel aus der [Tutorial-README](../README.md) gilt unverändert: erst
selbst versuchen, und das Listing aufschlagen, wenn du feststeckst oder fertig bist.

> **Code und Oberfläche sind englisch.** Snapshots und Referenz haben englische Kommentare und
> eine englische Oberfläche; Deutsch kommt in [Kapitel 21](21-i18n.md) als zweite Sprache dazu.
> Die Codeblöcke in den Kapiteln entsprechen den Snapshots genau, damit dein `diff` sauber
> bleibt.

> **Zwei Wörter, zwei Bedeutungen.** *Kapitel* heißt in diesem Tutorial immer eine Seite von
> hier — die Nummern 00 bis 21. Die Erklärseiten in [`konzepte/`](../konzepte/) haben ihre
> eigenen Nummern und werden deshalb mit ihrem Titel genannt, nie mit einer Nummer.

> **Zu den Begriffen.** Fließtext ist deutsch, Fachbegriffe bleiben englisch: Store, Draft,
> Guard, Composable, Props, Slots, Seed, Theme, Layout, localStorage. Die
> [Ansicht der Lehrenden](../konzepte/10-dozenten-view.md) schreibt an einigen Stellen
> „Entwurf", wo hier „Draft" steht — gemeint ist dasselbe.

> **Am Ende jedes Kapitels steht ein Commit.** Ein Kapitel, ein Commit: dein Nachbau bekommt
> damit eine Historie, in der du jeden Zwischenstand wiederfindest — und du kannst jederzeit
> auf einen laufenden Stand zurück, statt eine halb umgebaute App zu retten. Die Nachricht ist
> jeweils vorgeschlagen, [Kapitel 00](00-projekt-anlegen.md) legt das Repo an.

## Die Kapitelübersicht

```mermaid
flowchart TD
  subgraph A["A · Ein Bildschirm (00–03)"]
    direction LR
    S00["00 Projekt anlegen"] --> S01["01 erste Noten"] --> S02["02 erste Komponente"] --> S03["03 Eingabe, roh"]
  end
  subgraph B["B · Daten und Struktur (04–05)"]
    direction LR
    S04["04 Seed und Typen"] --> S05["05 Fächerliste"]
  end
  subgraph C["C · Routing und Login (06–09)"]
    direction LR
    S06["06 Router, zwei Views"] --> S07["07 Login-Mock"] --> S08["08 Auth-Store"] --> S09["09 Guards"]
  end
  subgraph D["D · Die Fachlichkeit (10–15)"]
    direction LR
    S10["10 Grades-Store, Draft"] --> S11["11 GradeInput"] --> S12["12 localStorage"]
    S12 --> S13["13 Dashboard"] --> S14["14 Klassenspiegel"] --> S15["15 vier Akademien"]
  end
  subgraph E["E · Feinschliff und Ausliefern (16–21)"]
    direction LR
    S16["16 Base-Components"] --> S17["17 Tailwind-Layout"] --> S18["18 Academy-Themes"]
    S18 --> S19["19 Tests"] --> S20["20 Build"] --> S21["21 i18n"]
  end

  A --> B --> C --> D --> E
```

## Kapitel → Konzepte

| Kapitel | Was am Ende läuft | Zeit | Konzepte |
| --- | --- | --- | --- |
| [00 — Projekt anlegen](00-projekt-anlegen.md) | ein leeres Projekt mit Vue 3 + Vite und Tailwind, im DevContainer | 1–1,5 h | [Setup](../konzepte/00-setup.md), [Projektanatomie und npm](../konzepte/16-projektanatomie.md) |
| [01 — Erste Noten](01-erste-noten.md) | eine Notenliste mit Durchschnitt, alles in `App.vue`; Vue DevTools | 1–1,5 h | [Vue-Reaktivität](../konzepte/04-vue-reactivity.md), [Debugging](../konzepte/17-debugging.md) |
| [02 — Erste Komponente](02-erste-komponente.md) | `GradeBadge` und `StatTile` als eigene Dateien; ESLint und Prettier | 1–1,5 h | [Komponenten](../konzepte/05-komponenten.md), [Projektanatomie und npm](../konzepte/16-projektanatomie.md) |
| [03 — Eingabe, roh](03-eingabe-roh.md) | Noten hinzufügen und entfernen | 0,5–1 h | [Vue-Reaktivität](../konzepte/04-vue-reactivity.md), [Komponenten](../konzepte/05-komponenten.md) |
| [04 — Seed und Typen](04-seed-und-typen.md) | echte Fächer und Lernende aus `src/data/` | 1,5–2,5 h | [TypeScript](../konzepte/03-typescript.md), [Domänenmodell](../konzepte/06-domaenenmodell.md) |
| [05 — Fächerliste](05-fachliste.md) | Tabelle mit Fortschritt und Durchschnitt | 1–1,5 h | [Domänenmodell](../konzepte/06-domaenenmodell.md) |
| [06 — Router, zwei Views](06-router-zwei-views.md) | Liste und Bewertungsformular unter eigenen URLs | 1–1,5 h | [Vue Router](../konzepte/07-router.md) |
| [07 — Login-Mock](07-login-mock.md) | ein Login-Bildschirm, der noch nichts prüft | 0,5–1 h | [Vue Router](../konzepte/07-router.md) |
| [08 — Auth-Store](08-auth-store.md) | echter Login gegen die Stammdaten, mit Pinia | 1–1,5 h | [Pinia](../konzepte/08-pinia.md) |
| [09 — Guards](09-router-guards.md) | geschützte Routen, Rollen, Logout | 1–1,5 h | [Vue Router](../konzepte/07-router.md), [Pinia](../konzepte/08-pinia.md) |
| [10 — Grades-Store und Draft](10-grades-store-und-draft.md) | Noten eintragen, speichern, verwerfen | 1,5–2 h | [Pinia](../konzepte/08-pinia.md), [Ansicht der Lehrenden](../konzepte/10-dozenten-view.md) |
| [11 — GradeInput](11-grade-input.md) | robuste Eingabe, Zufallswerte, Rückfrage beim Verlassen | 1,5–2 h | [Ansicht der Lehrenden](../konzepte/10-dozenten-view.md) |
| [12 — localStorage](12-localstorage-composable.md) | alles überlebt den Reload | 1–1,5 h | [Composables](../konzepte/09-composables.md) |
| [13 — Student-Dashboard](13-student-dashboard.md) | die eigenen Noten über alle Fächer | 1–1,5 h | [Ansicht der Lernenden](../konzepte/11-studierenden-view.md) |
| [14 — Klassenspiegel](14-klassenspiegel-chart.md) | anonymer Vergleich mit Balkendiagramm | 1,5–2 h | [Composables](../konzepte/09-composables.md), [Ansicht der Lernenden](../konzepte/11-studierenden-view.md) |
| [15 — Vier Akademien](15-vier-akademien.md) | die Akademie als Dimension im Datenmodell | 2–3 h | [Domänenmodell](../konzepte/06-domaenenmodell.md) |
| [16 — Base-Components](16-base-components.md) | `components/base/`, Slots, generische Tabelle | 2–3 h | [Komponenten](../konzepte/05-komponenten.md) |
| [17 — Tailwind-Layout](17-tailwind-layout.md) | Design-Tokens, Navigation, Banner | 1,5–2,5 h | [Styling mit Tailwind](../konzepte/12-styling-tailwind.md) |
| [18 — Academy-Themes](18-academy-themes.md) | vier Erscheinungsbilder an einem Attribut | 1,5–2 h | [Styling mit Tailwind](../konzepte/12-styling-tailwind.md) |
| [19 — Tests](19-tests-vitest.md) | Vitest über `lib/`, Stores und Komponenten | 2–3 h | [Tests mit Vitest](../konzepte/13-tests-vitest.md) |
| [20 — Build und Deployment](20-build-deployment.md) | Produktions-Build im Container | 1–1,5 h | [Build und Deployment](../konzepte/14-build-deployment.md) |
| [21 — i18n](21-i18n.md) | die App spricht zwei Sprachen | 2–3 h | [Mehrsprachigkeit](../konzepte/15-mehrsprachigkeit.md) |

**Zusammen rund 29–42 Stunden** — dieselbe Arbeit, die die Konzeptseiten von
*Vue-Reaktivität* bis *Mehrsprachigkeit* mit 24–35 Stunden veranschlagen, plus das Setup. Der Unterschied ist
der Aufschlag dafür, dass du manche Datei zweimal anfasst: einmal vereinfacht, einmal richtig.
Das ist kein verlorener Aufwand, sondern der Punkt der Übung.

[Kapitel 00](00-projekt-anlegen.md) legt das Projekt an; Node brauchst du dafür auf deinem
Rechner nicht.

## Werkzeuge kommen, wenn sie gebraucht werden

Das Gerüst ist Vue 3 + Vite + TypeScript, sonst nichts. Jedes weitere Werkzeug kommt in dem
Kapitel, in dem es ein Problem löst, das du gerade hattest, und du installierst es selbst:

| Kapitel | Kommt dazu |
| --- | --- |
| [00](00-projekt-anlegen.md) | create-vite `vue-ts` (vue, vite, typescript, vue-tsc), dann Tailwind als dein erstes `npm install` |
| [01](01-erste-noten.md) | `vite-plugin-vue-devtools` |
| [02](02-erste-komponente.md) | Prettier, ESLint mit `eslint-plugin-vue`, oxlint, `npm-run-all2`, `.editorconfig` |
| [04](04-seed-und-typen.md) | der Alias `@`, in `vite.config.ts` **und** `tsconfig.app.json` |
| [06](06-router-zwei-views.md) | `vue-router` |
| [08](08-auth-store.md) | `pinia` |
| [17](17-tailwind-layout.md) | kein Paket: Design-Tokens mit `@theme` ersetzen die rohen Palettenfarben |
| [19](19-tests-vitest.md) | `vitest`, `@vue/test-utils`, `jsdom`, `@vitest/eslint-plugin` |
| [20](20-build-deployment.md) | `Containerfile`, `nginx.conf`, ein CI-Workflow |
| [21](21-i18n.md) | `vue-i18n` |

## Konzepte → Kapitel

| Konzeptseite | Kapitel |
| --- | --- |
| [Setup](../konzepte/00-setup.md) | [00](00-projekt-anlegen.md) |
| [Projektanatomie und npm](../konzepte/16-projektanatomie.md) | [00](00-projekt-anlegen.md), [02](02-erste-komponente.md), [06](06-router-zwei-views.md) und jedes Kapitel, das ein Paket installiert |
| [Debugging](../konzepte/17-debugging.md) | [01](01-erste-noten.md), und immer dann, wenn etwas nicht funktioniert |
| [JavaScript-Grundlagen](../konzepte/01-js-grundlagen.md) bis [TypeScript](../konzepte/03-typescript.md) | keine; `playground/` statt App |
| [Vue-Reaktivität](../konzepte/04-vue-reactivity.md) | [01](01-erste-noten.md), [03](03-eingabe-roh.md) |
| [Komponenten](../konzepte/05-komponenten.md) | [02](02-erste-komponente.md), [03](03-eingabe-roh.md), [16](16-base-components.md) |
| [Domänenmodell](../konzepte/06-domaenenmodell.md) | [04](04-seed-und-typen.md), [05](05-fachliste.md), [15](15-vier-akademien.md) |
| [Vue Router](../konzepte/07-router.md) | [06](06-router-zwei-views.md), [07](07-login-mock.md), [09](09-router-guards.md) |
| [Pinia](../konzepte/08-pinia.md) | [08](08-auth-store.md), [09](09-router-guards.md), [10](10-grades-store-und-draft.md) |
| [Composables](../konzepte/09-composables.md) | [12](12-localstorage-composable.md), [14](14-klassenspiegel-chart.md) |
| [Ansicht der Lehrenden](../konzepte/10-dozenten-view.md) | [10](10-grades-store-und-draft.md), [11](11-grade-input.md) |
| [Ansicht der Lernenden](../konzepte/11-studierenden-view.md) | [13](13-student-dashboard.md), [14](14-klassenspiegel-chart.md) |
| [Styling mit Tailwind](../konzepte/12-styling-tailwind.md) | [17](17-tailwind-layout.md), [18](18-academy-themes.md) |
| [Tests mit Vitest](../konzepte/13-tests-vitest.md) | [19](19-tests-vitest.md) |
| [Build und Deployment](../konzepte/14-build-deployment.md) | [20](20-build-deployment.md) |
| [Mehrsprachigkeit](../konzepte/15-mehrsprachigkeit.md) | [21](21-i18n.md) |

## Zwei Abweichungen von der Kapitelreihenfolge

Beide sind Absicht.

**Die vier Akademien kommen erst in Kapitel 15.** Das
[Domänenmodell](../konzepte/06-domaenenmodell.md) führt sie sofort ein, weil sie
fachlich zum Datenmodell gehören. Zum Bauen ist das der falsche Moment: du kämpfst dann von
Anfang an gleichzeitig mit `Grade`, `Subject`, `Student` **und** mit der Frage, wer wen sehen
darf. Deshalb bauen die Kapitel 04–14 mit *einer* Akademie, und Kapitel 15 zieht die Dimension
nachträglich ein. Das ist unbequem — genau darin liegt der Lerneffekt: du merkst, an wie vielen
Stellen eine vergessene Dimension nachträglich auftaucht, und warum die Konzeptseite sie lieber
gleich im Typsystem hätte.

**Basiskomponenten und Styling wandern nach hinten (16–18).** Bis Kapitel 16 hat jedes Kapitel
einen kurzen Abschnitt **Feinschliff** mit einer Handvoll Tailwind-Utilities — Schrift, Abstände,
ein Farbakzent —, mit rohen Palettenfarben wie `bg-slate-100`. Design-Tokens lohnen erst, wenn
feststeht, welche Komponenten es überhaupt gibt; Kapitel 17 ersetzt dann die rohen Farben durch
Tokens, und du erlebst selbst, warum sich das lohnt. Den Hintergrund liefern die
[Tailwind-Grundlagen](../konzepte/12-styling-tailwind.md#tailwind-grundlagen).

## Der Aufbau eines Kapitels

Jede Datei hat dieselben Abschnitte:

| Abschnitt | Wofür |
| --- | --- |
| Kopfzeile | Zeit und die Konzeptseiten, die dazugehören |
| Wo du stehst | der Stand nach dem vorigen Kapitel |
| Was dazukommt | ein Satz |
| Diagramm | die Architektur, wie sie nach diesem Kapitel aussieht |
| Der Weg | die einzelnen Schritte, jeder konkret genug zum Abtippen |
| Feinschliff (00–16) | zwei bis fünf Tailwind-Utilities — Teil des Snapshots, also tipp sie mit |
| Was noch vereinfacht ist | **der wichtigste Abschnitt** — mit Verweis auf das Kapitel, das es aufräumt |
| Review | was im Browser passieren muss |
| Commit | der vorgeschlagene Commit für diesen Stand |
| Zum Nachlesen | Konzeptseiten |
| Code am Ende dieses Kapitels | generiertes Listing: Link zum Snapshot, `diff`-Befehl, Dateibaum, jede neue oder geänderte Datei |

Im Diagramm ist neu Hinzugekommenes **dick umrandet** und mit `+` markiert:

```mermaid
flowchart LR
  Alt["App.vue"] --> Neu["+ GradeBadge.vue"]
  classDef neu stroke-width:3px
  class Neu neu
```

Los geht es mit [Kapitel 00](00-projekt-anlegen.md).
