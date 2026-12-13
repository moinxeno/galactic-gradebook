# Die Build-Spur — das Projekt in 22 Kapiteln

Hier ist das Tutorial der Sammlung: Kapitel, die **Arbeit** in Schritte schneiden. Jedes Kapitel
endet in einem Stand, den du im Browser sehen kannst, und jedes lässt bewusst etwas vereinfacht,
das ein späteres aufräumt. Erst stehen die Noten hartcodiert in `App.vue`. Dann kommen sie aus
einem Seed. Dann aus einem Store. Dann überleben sie den Reload. Und ganz am Ende gibt es vier
Akademien statt einer.

## So benutzt du ein Kapitel

```
Kapitel aufschlagen  →  „Was dazukommt" lesen  →  Konzeptseite lesen  →  bauen  →  Review
```

Das Kapitel sagt **was und in welcher Reihenfolge**. Die Konzeptseite erklärt **warum und wie**.
Für einzelne Aufgaben gibt es die [How-tos](../how-to/README.md), für Fakten und Fehlerbilder die
[Nachschlageseiten](../lookup/README.md).

## Snapshots: der Code nach jedem Kapitel

Zu jedem Kapitel gibt es ein vollständiges, lauffähiges Projekt in
[`tutorial/steps/`](../../steps/README.md): `tutorial/steps/00-scaffold/` bis `tutorial/steps/20-build-deployment/`,
und `reference/` ist der Stand nach Kapitel 21. Jedes Kapitel endet mit einem Abschnitt **Code
am Ende dieses Kapitels**, der jede neue oder geänderte Datei vollständig zeigt (geänderte Dateien als
Diff), dazu ein `diff`-Befehl, mit dem du dein Projekt mit dem Snapshot vergleichst.

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/07-login-mock
```

Die Listings werden von `scripts/listings.mjs` aus den Snapshots erzeugt, sie können also nicht
auseinanderlaufen. In einer geänderten Datei sind neue Zeilen mit `+` (grün) und entfernte mit `-`
(rot) markiert. Du siehst die ganze Datei so, wie ein Editor nicht committete Änderungen zeigt.

Am meisten lernst du durch Tippen und Ausprobieren. Ein Kapitel funktioniert deshalb in drei Stufen,
in dieser Reihenfolge:

1. **Abtippen.** Das Kapitel zeigt den Code, den du schreibst, Datei für Datei, und sagt, wohin er
   gehört. Tippe ihn ab, speichere, sieh im Browser nach. Ist eine Datei reine Daten (lange
   Seed-Listen, Übersetzungen), steht das im Text, und du kopierst sie, statt sie zu tippen.
2. **Vergleichen.** Passt deine App nicht, führe `scripts/compare.sh 07` im Tutorial-Repository aus.
   Das Skript öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links und den Snapshot
   rechts, sodass du nur den Unterschied siehst.
3. **Eine Datei kopieren.** Nur wenn du gar nicht weiterkommst, kopiert
   `scripts/compare.sh 07 --copy src/App.vue` eine einzelne Datei aus dem Snapshot in dein Projekt.
   Siehe [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

**So liest du einen Codeblock.** Über jedem Block steht fett die Datei, in der er steht, mit dem
Zeichen aus dem Dateibaum am Kapitelende: **★** heißt, du legst die Datei neu an, **✎**, du änderst
eine vorhandene. Bei der ersten Erwähnung in einem Kapitel steht dahinter „neue Datei“ oder
„geändert“; ein weiterer Block derselben Datei trägt nur den Pfad. Ein ✎-Block besteht nicht nur aus neuen
Zeilen: Was schon in deiner Datei steht, zeigt dir die **Stelle**, und du tippst, was fehlt oder
anders ist. Eine Zeile `…` steht für Code, den du unverändert lässt.

Das Listing **Code am Ende dieses Kapitels** ist zum Prüfen gedacht, wenn du fertig bist, oder um
eine Datei vollständig nachzuschlagen.

> **Code und Oberfläche sind englisch.** Snapshots und Referenz haben englische Kommentare und
> eine englische Oberfläche; Deutsch kommt in [Kapitel 21](21-i18n.md) als zweite Sprache dazu.
> Die Codeblöcke in den Kapiteln entsprechen den Snapshots genau, damit dein `diff` sauber
> bleibt.

> **Zwei Wörter, zwei Bedeutungen.** *Kapitel* heißt in diesem Tutorial immer eine Seite von
> hier — die Nummern 00 bis 21. Die Erklärseiten in [`concepts/`](../concepts/) haben ihre
> eigenen Nummern und werden deshalb mit ihrem Titel genannt, nie mit einer Nummer.

> **Am Ende jedes Kapitels steht ein Commit.** Ein Kapitel, ein Commit: dein Nachbau bekommt
> damit eine Historie, in der du jeden Zwischenstand wiederfindest — und du kannst jederzeit
> auf einen laufenden Stand zurück, statt eine halb umgebaute App zu retten. Die Nachricht ist
> jeweils vorgeschlagen, [Kapitel 00](00-scaffold.md) legt das Repo an.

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
| [00 — Projekt anlegen](00-scaffold.md) | ein leeres Projekt mit Vue 3 + Vite und Tailwind, im DevContainer | 1–1,5 h | [Setup](../concepts/00-setup.md), [Projektanatomie und npm](../concepts/16-project-anatomy.md) |
| [01 — Erste Noten](01-first-grades.md) | eine Notenliste mit Durchschnitt, alles in `App.vue`; Vue DevTools | 1–1,5 h | [Vue-Reaktivität](../concepts/04-vue-reactivity.md), [Debugging](../concepts/17-debugging.md) |
| [02 — Erste Komponente](02-first-component.md) | `GradeBadge` und `StatTile` als eigene Dateien; ESLint und Prettier | 1–1,5 h | [Komponenten](../concepts/05-components.md), [Projektanatomie und npm](../concepts/16-project-anatomy.md) |
| [03 — Eingabe, roh](03-raw-input.md) | Noten hinzufügen und entfernen | 0,5–1 h | [Vue-Reaktivität](../concepts/04-vue-reactivity.md), [Komponenten](../concepts/05-components.md) |
| [04 — Seed und Typen](04-seed-and-types.md) | echte Fächer und Lernende aus `src/data/` | 1,5–2,5 h | [TypeScript](../concepts/03-typescript.md), [Domänenmodell](../concepts/06-domain-model.md) |
| [05 — Fächerliste](05-subject-list.md) | Tabelle mit Fortschritt und Durchschnitt | 1–1,5 h | [Domänenmodell](../concepts/06-domain-model.md) |
| [06 — Router, zwei Views](06-router-two-views.md) | Liste und Bewertungsformular unter eigenen URLs | 1–1,5 h | [Vue Router](../concepts/07-router.md) |
| [07 — Login-Mock](07-login-mock.md) | ein Login-Bildschirm, der noch nichts prüft | 0,5–1 h | [Vue Router](../concepts/07-router.md) |
| [08 — Auth-Store](08-auth-store.md) | echter Login gegen die Stammdaten, mit Pinia | 1–1,5 h | [Pinia](../concepts/08-pinia.md) |
| [09 — Guards](09-router-guards.md) | geschützte Routen, Rollen, Logout | 1–1,5 h | [Vue Router](../concepts/07-router.md), [Pinia](../concepts/08-pinia.md) |
| [10 — Grades-Store und Draft](10-grades-store-and-draft.md) | Noten eintragen, speichern, verwerfen | 1,5–2 h | [Pinia](../concepts/08-pinia.md), [Entwürfe und abgeleiteter Zustand](../concepts/10-drafts-and-derived-state.md) |
| [11 — GradeInput](11-grade-input.md) | robuste Eingabe, Zufallswerte, Rückfrage beim Verlassen | 1,5–2 h | [Entwürfe und abgeleiteter Zustand](../concepts/10-drafts-and-derived-state.md) |
| [12 — localStorage](12-localstorage-composable.md) | alles überlebt den Reload | 1–1,5 h | [Composables](../concepts/09-composables.md) |
| [13 — Student-Dashboard](13-trainee-dashboard.md) | die eigenen Noten über alle Fächer | 1–1,5 h | [Abgeleitete Daten und leere Zustände](../concepts/11-derived-data-and-empty-states.md) |
| [14 — Klassenspiegel](14-cohort-comparison-chart.md) | anonymer Vergleich mit Balkendiagramm | 1,5–2 h | [Composables](../concepts/09-composables.md), [Abgeleitete Daten und leere Zustände](../concepts/11-derived-data-and-empty-states.md) |
| [15 — Vier Akademien](15-four-academies.md) | die Akademie als Dimension im Datenmodell | 2–3 h | [Domänenmodell](../concepts/06-domain-model.md) |
| [16 — Base-Components](16-base-components.md) | `components/base/`, Slots, generische Tabelle | 2–3 h | [Komponenten](../concepts/05-components.md) |
| [17 — Tailwind-Layout](17-tailwind-layout.md) | Design-Tokens, Navigation, Banner | 1,5–2,5 h | [Styling mit Tailwind](../concepts/12-styling-tailwind.md) |
| [18 — Academy-Themes](18-academy-themes.md) | vier Erscheinungsbilder an einem Attribut | 1,5–2 h | [Styling mit Tailwind](../concepts/12-styling-tailwind.md) |
| [19 — Tests](19-tests-vitest.md) | Vitest über `lib/`, Stores und Komponenten | 2–3 h | [Tests mit Vitest](../concepts/13-tests-vitest.md) |
| [20 — Build und Deployment](20-build-deployment.md) | Produktions-Build im Container | 1–1,5 h | [Build und Deployment](../concepts/14-build-deployment.md) |
| [21 — i18n](21-i18n.md) | die App spricht zwei Sprachen | 2–3 h | [Mehrsprachigkeit](../concepts/15-i18n.md) |

**Zusammen rund 28–41 Stunden.** Darin steckt der Aufschlag dafür, dass du manche Datei zweimal
anfasst: einmal vereinfacht, einmal richtig. Das ist kein verlorener Aufwand, sondern der Punkt
der Übung.

[Kapitel 00](00-scaffold.md) legt das Projekt an; Node brauchst du dafür auf deinem
Rechner nicht.

## Werkzeuge kommen, wenn sie gebraucht werden

Das Gerüst ist Vue 3 + Vite + TypeScript, sonst nichts. Jedes weitere Werkzeug kommt in dem
Kapitel, in dem es ein Problem löst, das du gerade hattest, und du installierst es selbst. Die
ganze Liste: [Werkzeuge je Kapitel](../lookup/tools-by-chapter.md).

## Konzepte → Kapitel

| Konzeptseite | Kapitel |
| --- | --- |
| [Setup](../concepts/00-setup.md) | [00](00-scaffold.md) |
| [Projektanatomie und npm](../concepts/16-project-anatomy.md) | [00](00-scaffold.md), [02](02-first-component.md), [06](06-router-two-views.md) und jedes Kapitel, das ein Paket installiert |
| [Debugging](../concepts/17-debugging.md) | [01](01-first-grades.md), und immer dann, wenn etwas nicht funktioniert |
| [JavaScript-Grundlagen](../concepts/01-js-fundamentals.md) bis [TypeScript](../concepts/03-typescript.md) | die [Grundlagen-Lektionen](../fundamentals/README.md), vor Kapitel 00 |
| [Vue-Reaktivität](../concepts/04-vue-reactivity.md) | [01](01-first-grades.md), [03](03-raw-input.md) |
| [Komponenten](../concepts/05-components.md) | [02](02-first-component.md), [03](03-raw-input.md), [16](16-base-components.md) |
| [Domänenmodell](../concepts/06-domain-model.md) | [04](04-seed-and-types.md), [05](05-subject-list.md), [15](15-four-academies.md) |
| [Vue Router](../concepts/07-router.md) | [06](06-router-two-views.md), [07](07-login-mock.md), [09](09-router-guards.md) |
| [Pinia](../concepts/08-pinia.md) | [08](08-auth-store.md), [09](09-router-guards.md), [10](10-grades-store-and-draft.md) |
| [Composables](../concepts/09-composables.md) | [12](12-localstorage-composable.md), [14](14-cohort-comparison-chart.md) |
| [Entwürfe und abgeleiteter Zustand](../concepts/10-drafts-and-derived-state.md) | [10](10-grades-store-and-draft.md), [11](11-grade-input.md) |
| [Abgeleitete Daten und leere Zustände](../concepts/11-derived-data-and-empty-states.md) | [13](13-trainee-dashboard.md), [14](14-cohort-comparison-chart.md) |
| [Styling mit Tailwind](../concepts/12-styling-tailwind.md) | [17](17-tailwind-layout.md), [18](18-academy-themes.md) |
| [Tests mit Vitest](../concepts/13-tests-vitest.md) | [19](19-tests-vitest.md) |
| [Build und Deployment](../concepts/14-build-deployment.md) | [20](20-build-deployment.md) |
| [Mehrsprachigkeit](../concepts/15-i18n.md) | [21](21-i18n.md) |

## Zwei Abweichungen von der Kapitelreihenfolge

Beide sind Absicht.

**Die vier Akademien kommen erst in Kapitel 15.** Das
[Domänenmodell](../concepts/06-domain-model.md) führt sie sofort ein, weil sie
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
[Tailwind-Grundlagen](../concepts/12-styling-tailwind.md#tailwind-grundlagen).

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
  Old["App.vue"] --> New["+ GradeBadge.vue"]
  classDef new stroke-width:3px
  class New new
```

Los geht es mit [Kapitel 00](00-scaffold.md).
