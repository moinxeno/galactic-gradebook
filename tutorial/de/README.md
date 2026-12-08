# Galactic Gradebook — Tutorial

Bau dir eine kleine, vollständige Vue-3-Anwendung von Grund auf: **Galactic Gradebook**, eine
Ausbildungsverwaltung für vier Star-Wars-Akademien. Lehrende tragen Bewertungen von 1 bis 5
ein, Lernende sehen ihre eigenen und den anonymen Vergleich mit ihrem Jahrgang. Jede Akademie
— Jedi, Sith, Imperium, Rebellen — hat ihr eigenes Erscheinungsbild.

Das Ziel ist nicht die App. Das Ziel ist, dass du danach eigene Projekte in JavaScript,
TypeScript und Vue anfangen kannst, ohne bei jedem zweiten Schritt zu suchen.

## Für wen das geschrieben ist

Für jemanden, der **programmieren kann, aber nicht in diesem Ökosystem**: Scripting,
Automatisierung, Container, CI sind vertraut; JavaScript, TypeScript und Vue sind es nicht.

Deshalb steht hier nirgends, was eine Variable oder eine Schleife ist. Stattdessen gibt es
überall dort ausführliche Erklärungen, wo JavaScript sich **anders verhält, als du es aus
anderen Sprachen erwartest** — daran scheitern Umsteiger, nicht an den Grundlagen. Diese
Stellen sind markiert:

> **Anders als du es kennst**
> Kurzer Abgleich mit Python, Bash oder Go.

## Wie du damit arbeitest

Das Repo hat **drei Teile**:

| Ordner | Rolle |
| --- | --- |
| `tutorial/` (dieser hier) | Lektionen, How-tos, Nachschlageseiten, Erklärungen und Übungen |
| `steps/` | das vollständige Projekt nach jedem Kapitel, 00 bis 20 — siehe [steps/README.md](../../steps/README.md) |
| `reference/` | die fertige App, zugleich der Stand nach Kapitel 21 |

Und dazu **dein eigenes Projekt**, das du in [Kapitel 00](build/00-projekt-anlegen.md) anlegst —
in einem *eigenen* Repo daneben, z. B. `~/projects/nodejs/my-gradebook`. Warum getrennt: dein Nachbau soll eine
eigene Historie bekommen, und du sollst ihn wegwerfen und neu anfangen können, ohne dieses
Repo anzufassen.

Die Referenz ist **kein Vorlagenordner zum Kopieren**. Sie ist dein Nachschlagewerk: erst
selbst versuchen, und wenn es klemmt oder du wissen willst, wie es sauberer ginge, dort
nachsehen. Konzeptseiten enden mit den passenden Dateipfaden — die beginnen mit
`reference/` und meinen immer die fertige App, nie dein Projekt.

Willst du einen Zwischenstand statt der fertigen App prüfen, endet jedes Kapitel mit **Code am
Ende dieses Kapitels**: dem vollständigen Listing jeder Datei, die es angefasst hat, und einem
`diff`-Befehl gegen den passenden Snapshot in `steps/`.

> **Ein Hinweis zum Code.** Kommentare in `steps/` und `reference/` sind englisch, ebenso die
> Oberfläche der App. Deutsch kommt in Kapitel 21 als zweite Sprache dazu.

## Fünf Arten von Seiten

Die Seiten sind danach sortiert, wofür du sie brauchst, nach [Diátaxis](https://diataxis.fr/).
Jede Seite hat eine dieser Aufgaben und verweist für den Rest auf die anderen.

| Ordner | Art | Nimm ihn, wenn du … |
| --- | --- | --- |
| [`build/`](build/README.md) | Tutorial | **beim Bauen lernen** willst: 22 Kapitel (00–21), die die App Schritt für Schritt aufbauen |
| [`grundlagen/`](grundlagen/README.md) | Tutorial | zuerst **die Sprache lernen** willst, mit Übungen und Tests, ohne Vue |
| [`how-to/`](how-to/README.md) | How-to | **eine Aufgabe erledigen** willst, die du schon verstehst |
| [`nachschlagen/`](nachschlagen/README.md) | Referenz | eine Route, einen Befehl, ein Symptom oder ein Wort **nachschlagen** willst |
| [`konzepte/`](konzepte/) | Erklärung | **verstehen** willst, warum etwas so funktioniert |

Der übliche Weg: Kapitel aufschlagen, die genannte Konzeptseite lesen, bauen, Review-Liste
durchgehen, committen. Die Konzeptseiten erklären; sie stellen keine Aufgaben und sind also kein
zweiter Weg, die App zu bauen.

> **Ein Wort zur Nummerierung.** Kapitel und Konzeptseiten sind getrennt nummeriert: *Kapitel 10*
> ist immer eine Seite aus `build/`. Die Konzeptseiten werden mit ihrem Titel genannt.

## Konzeptseiten und ihre Kapitel

| Seite | Erklärt | Kapitel |
| --- | --- | --- |
| [Setup](konzepte/00-setup.md) | warum ein DevContainer, Podman, was die Vorlage tut | [00](build/00-projekt-anlegen.md) |
| [Projektanatomie und npm](konzepte/16-projektanatomie.md) | die Dateien des Gerüsts, `package.json`, Lockfile, Semver | [00](build/00-projekt-anlegen.md), [02](build/02-erste-komponente.md), [06](build/06-router-zwei-views.md) |
| [Debugging](konzepte/17-debugging.md) | Fehler-Overlay, Konsole, Breakpoints, Vue DevTools, `vue-tsc` | [01](build/01-erste-noten.md) |
| [JavaScript-Grundlagen](konzepte/01-js-grundlagen.md) | Werte, Objekte und Arrays, Referenzsemantik | — |
| [Funktionen, Module, async](konzepte/02-js-fortgeschritten.md) | Arrow-Funktionen, `this`, Module, Promises | — |
| [TypeScript](konzepte/03-typescript.md) | Typen, Unions, Narrowing, Generics | [04](build/04-seed-und-typen.md) |
| [Vue-Reaktivität](konzepte/04-vue-reactivity.md) | SFC, `ref`, `computed`, `watch`, Templates, Lifecycle, asynchrone Daten | [01](build/01-erste-noten.md), [03](build/03-eingabe-roh.md) |
| [Komponenten](konzepte/05-komponenten.md) | Props, Emits, Slots, `v-model`, `provide`/`inject` | [02](build/02-erste-komponente.md), [16](build/16-base-components.md) |
| [Domänenmodell](konzepte/06-domaenenmodell.md) | Typen, Testdaten, die vier Akademien | [04](build/04-seed-und-typen.md), [05](build/05-fachliste.md), [15](build/15-vier-akademien.md) |
| [Vue Router](konzepte/07-router.md) | Routen, Parameter, Guards, Rollenschutz | [06](build/06-router-zwei-views.md), [07](build/07-login-mock.md), [09](build/09-router-guards.md) |
| [Pinia](konzepte/08-pinia.md) | Stores, `storeToRefs` | [08](build/08-auth-store.md), [10](build/10-grades-store-und-draft.md) |
| [Composables](konzepte/09-composables.md) | Logik mit Zustand außerhalb von Komponenten | [12](build/12-localstorage-composable.md), [14](build/14-klassenspiegel-chart.md) |
| [Entwürfe und abgeleiteter Zustand](konzepte/10-entwuerfe-und-abgeleiteter-zustand.md) | Kopie bearbeiten, ableiten, einmal schreiben | [10](build/10-grades-store-und-draft.md), [11](build/11-grade-input.md) |
| [Abgeleitete Daten und leere Zustände](konzepte/11-abgeleitete-daten-und-leerzustaende.md) | berechnete Ansichten, Anonymität, das Balkendiagramm | [13](build/13-student-dashboard.md), [14](build/14-klassenspiegel-chart.md) |
| [Styling mit Tailwind](konzepte/12-styling-tailwind.md) | Tailwind 4, Design-Tokens, vier Themes an einem Attribut | [17](build/17-tailwind-layout.md), [18](build/18-academy-themes.md) |
| [Tests mit Vitest](konzepte/13-tests-vitest.md) | was zu testen sich lohnt, und wie | [19](build/19-tests-vitest.md) |
| [Build und Deployment](konzepte/14-build-deployment.md) | Produktions-Build, Containerfile, nginx, CI | [20](build/20-build-deployment.md) |
| [Mehrsprachigkeit](konzepte/15-mehrsprachigkeit.md) | Sprachdateien, Plurale | [21](build/21-i18n.md) |

## Wie lange dauert das?

**Rund 34–50 Stunden**, wenn du alles selbst tippst und nicht aus der Referenz kopierst:

| Teil | Zeit |
| --- | --- |
| [Grundlagen](grundlagen/README.md), falls JavaScript und TypeScript neu sind | ~6–9 h |
| [Build-Spur](build/README.md), Kapitel 00–21 | ~28–41 h |

Die Grundlagen kannst du überspringen, wenn du die Sprachen schon kennst. Unsicher? Lass die Tests
im Playground laufen: wenn sich die Übungen leicht anfühlen, mach weiter. Bei zwei Abenden pro
Woche à zwei Stunden sind das etwa **zehn Wochen**:

| Woche | Kapitel | Ergebnis am Ende der Woche |
| --- | --- | --- |
| 1 | 00, 01 | Projekt läuft im Container, erster Bildschirm steht |
| 2 | — | Grundlagen erledigt, TypeScript sitzt |
| 3 | 02–05 | eigene Komponenten, Fächerliste aus dem Seed |
| 4 | 06–09 | Routen greifen, Anmeldung funktioniert |
| 5 | 10–12 | Bewertungen eintragen, speichern, Reload überlebt |
| 6 | 13–14 | eigene Bewertungen und der Vergleich mit Diagramm |
| 7 | 15 | vier Akademien im Datenmodell |
| 8 | 16–18 | vier Akademien sehen wirklich verschieden aus |
| 9 | 19–20 | Tests grün, Container gebaut |
| 10 | 21 | die App spricht zwei Sprachen |

> **Zwei Sätze zur Beruhigung.**
>
> Doppelt so lange zu brauchen ist normal und kein schlechtes Zeichen — die Zahlen sind eine
> Orientierung, damit du weißt, ob ein Kapitel noch in den Abend passt. Sie sind kein Soll.
>
> Und: Zeit, die in „warum funktioniert das jetzt nicht" fließt, ist nicht verlorene Zeit.
> Genau daran bleibt am meisten hängen.

## Was du brauchst

- **Podman** (getestet mit 6.0) und eine laufende Maschine: `podman machine start`
- **VS Code** mit der Erweiterung *Dev Containers* — plus einmalig in den User-Settings:
  <!-- example -->
  ```json
  "dev.containers.dockerPath": "podman"
  ```
- Node brauchst du auf deinem Rechner **nicht**. Alles läuft im Container.

## Ein Wort zum Thema

Die Akademien sind mehr als Dekoration: sie sind eine echte Dimension im Datenmodell. Ein
Padawan darf keine imperialen Fächer sehen, und der Vergleich zählt nur den eigenen Jahrgang.
Genau daran lernst du, wie man so eine Trennung in die *Datenstruktur* legt statt in die
Sorgfalt beim Programmieren — und wie vier komplett verschiedene Designs aus einem einzigen
HTML-Attribut entstehen.

Los geht es mit [Kapitel 00](build/00-projekt-anlegen.md) — die Seite
[Setup](konzepte/00-setup.md) erklärt nebenbei, was dabei passiert.
