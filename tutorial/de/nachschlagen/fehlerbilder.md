# Fehlerbilder

Symptom → Ursache. Jeder Abschnitt verweist auf die Seite, die den Mechanismus erklärt.

## DevContainer

Erklärt unter [Setup](../konzepte/00-setup.md).

| Symptom | Ursache |
| --- | --- |
| *Reopen in Container* tut nichts | `dev.containers.dockerPath` nicht auf `podman` gesetzt |
| `Cannot connect to Podman` | `podman machine start` vergessen |
| Container läuft, aber im Ordner liegt keine `package.json` | das Gerüst ist fehlgeschlagen (kein Netz) — Ausgabe von post-create lesen, dann `bash .devcontainer/post-create.sh` |
| Dateien auf dem Host gehören dir nicht | rootless-Maschine ohne `--userns=keep-id` — prüfen mit `podman info --format '{{.Host.Security.Rootless}}'` |
| `EACCES` bei `npm install` | das Volume gehört noch `root` — dafür ist `post-create.sh` da |
| Der Browser erreicht 5173 nicht | `host: '0.0.0.0'` fehlt — auch VS Code kommt an `localhost` nicht heran |
| `localhost:5173` geht, `127.0.0.1:5173` hängt | zwei konkurrierende Weiterleitungen — `appPort` neben der von VS Code |
| Änderungen kommen nicht an | `watch.usePolling` fehlt |
| `Cannot find module 'esbuild-linux-arm64'` | `node_modules` vom Host durchgereicht statt eines benannten Volumes |

## npm, Vite und TypeScript

Erklärt unter [Projektanatomie und npm](../konzepte/16-projektanatomie.md) und
[TypeScript](../konzepte/03-typescript.md).

| Symptom | Ursache |
| --- | --- |
| `vite: command not found` im Terminal | Programme liegen in `node_modules/.bin`; nimm `npm run dev` oder `npx vite` |
| Ein Typfehler taucht im Browser nie auf | Vite prüft keine Typen — `npm run type-check` ausführen |
| `Cannot find module '@/…'` im Editor, die App läuft aber | Alias nur in `vite.config.ts`, `paths` fehlt in `tsconfig.app.json` |
| `npm ci` scheitert mit „lock file out of sync" | `package.json` von Hand geändert, ohne danach `npm install` |
| Kolleg:innen bekommen andere Versionen | `package-lock.json` nicht committet |
| `import.meta.env.API_URL` ist `undefined` | nur `VITE_*`-Variablen erreichen den Browser |
| `npm install` bricht mit `ERESOLVE` ab | eine Peer Dependency passt nicht — siehe [Paket hinzufügen](../how-to/paket-hinzufuegen.md) |
| Der Typfehler ist weg, der Bug nicht | `any` oder `as` statt `unknown` und Type Guard |
| Das Ergebnis von `filter` ist noch `(Grade \| null)[]` | das Typprädikat `(n): n is Grade =>` fehlt |
| Ein `Record<Grade, number>` wird abgelehnt | es sind nicht alle fünf Schlüssel da |

## JavaScript

Erklärt unter [JavaScript-Grundlagen](../konzepte/01-js-grundlagen.md) und
[Funktionen, Module, async](../konzepte/02-js-fortgeschritten.md).

| Symptom | Ursache |
| --- | --- |
| Das Original-Array ist umsortiert | `sort` ohne vorherige Kopie |
| `reduce` wirft bei leerer Liste | kein Startwert |
| `0` oder `''` wird durch den Ersatzwert ersetzt | `\|\|`, wo `??` gemeint war |
| Ein einzelner Treffer kommt als Array zurück | `filter` liefert immer ein Array; für ein Element `find` |
| Verschachteltes statt flaches Array | `map`, wo `flatMap` gemeint war |
| Ein leeres Eingabefeld zählt als `0` | `Number('')` ist `0` — erst auf leer prüfen |
| Anfragen laufen nacheinander | `await` in einer Schleife statt `Promise.all` |

## Vue-Reaktivität und Templates

Erklärt unter [Vue-Reaktivität](../konzepte/04-vue-reactivity.md).

| Symptom | Ursache |
| --- | --- |
| Der Wert ändert sich nicht | `.value` im Skript vergessen |
| `[object Object]` oder `RefImpl` im Template | `.value` im Template ergänzt, oder ein Ref in einem normalen Objekt (Templates packen nur Refs der obersten Ebene aus) |
| `Cannot read properties of undefined` beim ersten Rendern | die Daten sind noch nicht da — mit `v-if` oder Standardwert absichern |
| Die falsche Zeile behält eine Eingabe | `:key="index"` statt der ID |
| `watch` feuert nie oder nur einmal | beobachtet wird ein Wert (`watch(count.value, …)`) statt einer Quelle (`watch(count, …)` oder `() => count.value`) |
| `watch` reagiert nicht auf verschachtelte Änderungen | `deep: true` fehlt |
| Die Liste aktualisiert sich nicht | Array mutiert, wo eine Zuweisung nötig war |

## Komponenten

Erklärt unter [Komponenten](../konzepte/05-komponenten.md).

| Symptom | Ursache |
| --- | --- |
| Warnung, wenn ein Kind eine Prop ändert | Props sind nur lesbar — in ein `ref` kopieren |
| Der Wert von `v-model` kommt nicht an | im Template `modelValue` statt `model-value` geschrieben |
| Leerer Rahmen, wo ein Slot sein sollte | der Slot wird nicht geprüft (`$slots.header`) |
| Ein Modal geht nach Escape nicht wieder auf | `@close` am `<dialog>` fehlt |
| Der Screenreader liest das falsche Label | doppelte IDs — `useId()` verwenden |

## Router

Erklärt unter [Vue Router](../konzepte/07-router.md).

| Symptom | Ursache |
| --- | --- |
| „no active Pinia" | Store außerhalb des Guards geholt, auf Modulebene |
| Endlose Weiterleitung | der Guard leitet auf eine Route um, die er wieder umleitet — die Ausnahme für `public`/`login` fehlt |
| Route-Parameter ist `undefined` | `props: true` vergessen |
| Direkter Aufruf einer URL gibt in Produktion 404 | kein SPA-Fallback auf dem Server, siehe [Build und Deployment](../konzepte/14-build-deployment.md) |
| Die View behält alte Daten, wenn sich nur der Parameter ändert | die Komponente wird wiederverwendet — die Prop mit `watch` beobachten statt in `onMounted` zu laden |
| Ungespeicherte Eingaben gehen beim Fachwechsel verloren | nur `onBeforeRouteLeave` gesetzt — `onBeforeRouteUpdate` ergänzen |
| Jemand sieht Daten einer fremden Akademie | eine ID aus der URL wird nachgeschlagen, ohne zu prüfen, wer sie sehen darf |

## Pinia

Erklärt unter [Pinia](../konzepte/08-pinia.md).

| Symptom | Ursache |
| --- | --- |
| Nach dem Destrukturieren eines Stores aktualisiert sich nichts | `storeToRefs` fehlt |
| Enter im Formularfeld tut nichts, Passwortmanager ignorieren das Formular | `<div>` mit Klick-Handler statt `<form>` |
| Veraltete Benutzerdaten nach geänderten Stammdaten | das ganze Benutzerobjekt statt der ID gespeichert |

## Composables und Persistenz

Erklärt unter [Composables](../konzepte/09-composables.md).

| Symptom | Ursache |
| --- | --- |
| Das Ergebnis bleibt auf dem ersten Wert stehen | kein `MaybeRefOrGetter` / `toValue` |
| Das Notenbuch wird nie gespeichert | `deep: true` fehlt |
| Weiße Seite, nachdem die gespeicherten Daten kaputt sind | kein `try`/`catch` um das Lesen aus `localStorage` |
| Warnungen zu Lifecycle oder `inject` aus einem Composable | in einem Callback aufgerufen statt auf oberster Ebene |
| Zustand überlebt, wo er nicht sollte | `ref` außerhalb der Funktion, obwohl jeder Aufrufer eigenen Zustand braucht |

## Formulare, Entwürfe und Diagramme

Erklärt unter [Entwürfe und abgeleiteter Zustand](../konzepte/10-entwuerfe-und-abgeleiteter-zustand.md)
und [Abgeleitete Daten und leere Zustände](../konzepte/11-abgeleitete-daten-und-leerzustaende.md).

| Symptom | Ursache |
| --- | --- |
| Nach dem Fachwechsel stehen die alten Bewertungen da | Watcher auf `props.subjectId` fehlt |
| Der Watcher feuert nie | `watch(props.subjectId, …)` statt `watch(() => props.subjectId, …)` |
| Beim ersten Laden ist alles leer | `immediate: true` fehlt |
| Typfehler bei `v-model` auf `draft[id]` | ein Index-Zugriff kann `undefined` sein — die zwei Hälften von `v-model` ausschreiben |
| Endlosschleife in `GradeInput` | der Vergleich vor der Zuweisung fehlt |
| Zufallswerte sind sofort gespeichert | in den Store statt in den Entwurf geschrieben |
| Die Balken sind unsichtbar | Prozenthöhe ohne Elternelement mit fester Höhe |
| Alle Balken wirken niedrig | auf die Summe statt auf den höchsten Balken skaliert |
| `NaN` im Diagramm | Division durch null bei leerer Verteilung |

## Styling

Erklärt unter [Styling mit Tailwind](../konzepte/12-styling-tailwind.md).

| Symptom | Ursache |
| --- | --- |
| Eine Farbe wirkt nicht | Klassenname zur Laufzeit zusammengebaut |
| Alles ungestylt | `@import 'tailwindcss'` fehlt, oder `main.css` wird in `main.ts` nicht importiert |
| `tailwind.config.js` wird ignoriert | Version 4 liest sie nicht mehr |
| Die Farbe wechselt nicht mit der Akademie | feste Farbe statt Token, oder das Token wird im `[data-academy]`-Block nicht überschrieben |
| Sith und Imperium sehen gleich aus | nur der Farbton unterscheidet sich — Fläche, Form und Schrift müssen es auch tun |
| Text auf dem Banner kaum lesbar | Abdunklung fehlt oder ist zu schwach; gegen das **hellste** Pixel prüfen |
| Text fällt auf dunklem Grund durch | Kontrast geschätzt statt gemessen |
| Beim Laden blitzt eine andere Palette auf | `data-academy` fehlt in `index.html` |
| Das Modal klebt oben links | `m-auto` fehlt — Tailwinds Preflight setzt `margin: 0` |
| Die ganze Seite scrollt seitlich | Tabelle ohne `overflow-x-auto` |
| Zahlen springen | `tabular-nums` fehlt |

## Tests

Erklärt unter [Tests mit Vitest](../konzepte/13-tests-vitest.md).

| Symptom | Ursache |
| --- | --- |
| „no active Pinia" | `setActivePinia(createPinia())` fehlt in `beforeEach` |
| Ein Test hängt vom vorigen ab | Store oder `localStorage` nicht zurückgesetzt |
| `localStorage` ist leer, obwohl gespeichert wurde | `await nextTick()` fehlt |
| Das DOM zeigt den alten Stand | `await` vor `trigger`, `setValue` oder `setProps` fehlt |
| `Property 'at' does not exist` | `tsconfig.vitest.json` hat `"lib": []` — auf `["ESNext"]` setzen |
| `showModal is not a function` | Lücke in jsdom — Ersatz in `vitest.setup.ts`, nicht in der Komponente |
| „no active effect scope" im Composable-Test | Composable mit Watchern außerhalb einer Komponente aufgerufen — in `effectScope()` packen |
| Mounten wirft, sobald eine Komponente `useI18n()` nutzt | i18n-Plugin fehlt — einmal in `vitest.setup.ts` über `config.global.plugins` bereitstellen |

## Übersetzungen

Erklärt unter [Mehrsprachigkeit](../konzepte/15-mehrsprachigkeit.md).

| Symptom | Ursache |
| --- | --- |
| Ein roher Schlüssel in der Oberfläche (`login.title`) | Schlüssel fehlt oder ist vertippt — das fängt der Vollständigkeitstest |
| Der Plural stimmt in einer Sprache nicht | die `\|`-Form fehlt in der Sprachdatei, oder `t(key)` ohne Anzahl aufgerufen |
| Eine neue Sprache taucht nicht auf | Sprachdateien im Code aufgezählt statt mit `import.meta.glob` gefunden |
| Die Sprachwahl ist nach dem Reload weg | nicht persistiert |
| Der Screenreader liest mit falscher Stimme | `<html lang>` läuft nicht mit |
| Typfehler in `createI18n` | vue-i18n leitet aus der ersten Sprachdatei ein festes Schema ab; bei per Glob gefundenen Dateien den Typ lockern |

## Debugging-Werkzeuge

Erklärt unter [Debugging](../konzepte/17-debugging.md).

| Symptom | Ursache |
| --- | --- |
| Breakpoints halten nicht | DevTools geschlossen, oder in *Sources* ist die gebündelte Datei offen — die `.vue`-Datei mit `Cmd+P` öffnen |
| Das Vue-Logo erscheint nicht | `vueDevTools()` fehlt in `plugins`, oder du bist auf `npm run preview` — DevTools laufen nur im Dev-Modus |
| Ein geloggtes Objekt zeigt einen anderen Wert als erwartet | die Konsole wertet beim Aufklappen aus — eine Kopie loggen |
| Typfehler im Editor, `type-check` ist grün (oder umgekehrt) | veralteter Language Server — neu starten |
