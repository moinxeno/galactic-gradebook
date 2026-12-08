# 16 — Projektanatomie und npm

> **Zeit:** ca. 45 Minuten · komm immer dann zurück, wenn ein Kapitel ein Paket installiert

## Ziel

Du weißt, wofür jede Datei ist, die das Gerüst angelegt hat, wie aus einem Aufruf von `/` eine
laufende Vue-App wird, und was mit `package.json` und `package-lock.json` passiert, wenn du etwas
installierst. Wenn `npm install` sich beschwert, kannst du die Beschwerde lesen.

---

## Die Dateien nach Kapitel 00

```
index.html            die Seite, die der Browser lädt — der Einstieg, nicht main.ts
src/
  main.ts             erzeugt die Vue-App und hängt sie in index.html ein
  App.vue             die Wurzelkomponente
  assets/main.css     globales CSS (Tailwinds @import)
public/
  favicon.svg         wird unverändert nach dist/ kopiert, erreichbar unter /favicon.svg
vite.config.ts        Plugins und Einstellungen des Dev-Servers
tsconfig.json         ein Knoten, der nur auf die beiden darunter zeigt
tsconfig.app.json     TypeScript-Regeln für src/ (läuft im Browser)
tsconfig.node.json    TypeScript-Regeln für vite.config.ts (läuft in Node)
package.json          Name, Scripts, Abhängigkeiten
package-lock.json     die exakten Versionen, die npm installiert hat — generiert, aber committet
.gitignore            node_modules, dist, Editor-Dateien
.vscode/extensions.json   empfiehlt die Vue-Extension, wenn jemand den Ordner öffnet
```

## Von `index.html` zur laufenden App

```mermaid
flowchart LR
  B["Browser fragt / an"] --> H["index.html"]
  H -->|"&lt;script type=module src=/src/main.ts&gt;"| M["main.ts"]
  M -->|"createApp(App)"| A["App.vue"]
  A -->|".mount('#app')"| D["&lt;div id=app&gt; in index.html"]
```

1. **`index.html` ist der Einstieg.** Anders als in vielen älteren Setups liegt sie im
   Projektwurzelverzeichnis, nicht in `public/`, und Vite behandelt sie als Quelltext: Es folgt
   dem Tag `<script type="module">`.
2. **`main.ts`** importiert das globale CSS, erzeugt die App mit `createApp(App)` und hängt sie
   in `<div id="app">` ein. Spätere Kapitel ergänzen hier `app.use(router)`,
   `app.use(createPinia())` und `app.use(i18n)` — Plugins werden **vor** `mount` registriert.
3. **`App.vue`** ist die Wurzel des Komponentenbaums. Alles Sichtbare hängt darunter.

### Was Vite in der Entwicklung tut — und im Build

| | `npm run dev` | `npm run build` |
| --- | --- | --- |
| Was der Browser bekommt | deine Quelldateien, ein ES-Modul pro Anfrage, bei Bedarf umgewandelt (`.vue` → JS, TS → JS) | ein paar gebündelte, minifizierte Dateien in `dist/assets/` mit einem Hash im Namen |
| Startzeit | Millisekunden, unabhängig von der Projektgröße | Sekunden |
| Typprüfung | **keine** — Vite entfernt Typen, ohne sie zu prüfen | `vue-tsc -b` läuft zuerst und bricht den Build bei einem Fehler ab |

Die zweite Zeile der letzten Spalte ist der Grund, warum `type-check` ein eigenes Script ist:
Im Dev-Modus zeigt sich ein Typfehler in deinem Editor, nie im Browser.

### `import.meta.env`

Vite ersetzt `import.meta.env.MODE`, `.DEV`, `.PROD` und deine eigenen `VITE_*`-Variablen (aus
einer `.env`-Datei) beim Bauen. Nur Variablen mit dem Präfix `VITE_` erreichen den Browser — ein
Schutz davor, versehentlich Geheimnisse auszuliefern. Die Typen dafür kommen aus
`"types": ["vite/client"]` in `tsconfig.app.json`; dieselbe Zeile bringt TypeScript bei, dass
`import logo from './logo.svg'` ein String ist.

## Drei `tsconfig`-Dateien

Der Code in `src/` läuft im Browser, `vite.config.ts` läuft in Node. Sie brauchen
unterschiedliche Regeln — `document` gibt es im einen, `process` im anderen. Deshalb:

- **`tsconfig.app.json`** — `extends` `@vue/tsconfig/tsconfig.dom.json` (Strict Mode,
  DOM-Typen), nimmt `src/**` auf.
- **`tsconfig.node.json`** — Node-Typen, nimmt `vite.config.ts` auf (später auch
  `vitest.config.ts`).
- **`tsconfig.json`** — `"files": []` und zwei `references`. Es prüft selbst nichts; es sagt
  `vue-tsc --build`, welche Projekte es gibt. Kapitel 19 ergänzt eine dritte Referenz für die
  Tests.

`vue-tsc --build` (oder `-b`) läuft die Referenzen ab und speichert Ergebnisse in
`node_modules/.tmp/*.tsbuildinfo`, deshalb ist der zweite Lauf schnell.

Eine Option, die dir in Kapitel 04 begegnet: Ein Pfad-Alias wie `@/` muss **zweimal** deklariert
werden — in `vite.config.ts` (damit der Bundler ihn auflöst) und in `tsconfig.app.json` unter
`paths` (damit der Typprüfer ihn kennt). Das sind zwei getrennte Werkzeuge, die die Konfiguration
des jeweils anderen nicht lesen.

## `package.json`

<!-- from: steps/00-scaffold/package.json -->
```json
{
  "name": "my-gradebook",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc -b && vite build",
    …
  },
  "dependencies": { "vue": "^3.5.46" },
  "devDependencies": {
    …
    "typescript": "~6.0.3",
    "vite": "^8.4.0",
    …
  }
}
```

- **`private: true`** — `npm publish` verweigert. Eine App ist keine Bibliothek.
- **`type: "module"`** — `.js`-Dateien in diesem Projekt sind ES-Module (`import`, nicht
  `require`).
- **`scripts`** — `npm run <name>`. Innerhalb eines Scripts liegen die Programme aus
  `node_modules/.bin` im `PATH`, deshalb funktioniert `vite` dort, aber nicht in einem nackten
  Terminal.

### `dependencies` vs. `devDependencies`

| | Landet im Browser-Bundle? | Beispiele hier |
| --- | --- | --- |
| `dependencies` (`npm install x`) | ja, wenn importiert | `vue`, `vue-router`, `pinia`, `vue-i18n` |
| `devDependencies` (`npm install -D x`) | nein — nur zum Bauen, Prüfen oder Testen nötig | `vite`, `typescript`, `vue-tsc`, `tailwindcss`, `eslint`, `vitest` |

Für eine App, die gebündelt wird, ist die Trennung vor allem Dokumentation — der Bundler nimmt
ohnehin nur auf, was importiert wird. Sie zählt trotzdem: Sie sagt der Leserin, woraus die App
*besteht*, und ein Produktions-`npm ci --omit=dev` überspringt die Dev-Hälfte.

### Versionsbereiche

| Geschrieben | Akzeptiert | Bedeutung |
| --- | --- | --- |
| `^3.5.46` | `>=3.5.46 <4.0.0` | neue Funktionen und Fehlerbehebungen, keine Breaking Changes — der npm-Standard |
| `~6.0.3` | `>=6.0.3 <6.1.0` | nur Fehlerbehebungen — benutzt für TypeScript, das in Minor-Versionen Dinge brechen kann |
| `3.5.46` | genau diese | festgenagelt |

Das beruht auf **Semver**: `MAJOR.MINOR.PATCH`, und nur ein Major-Sprung darf dich brechen. Das
ist ein Versprechen der Paketautoren, keine Garantie.

## `package-lock.json`

`package.json` sagt „irgendein 3.x ab 3.5.46". Die Lockfile sagt „genau 3.5.46, von dieser URL,
mit dieser Prüfsumme" — für jedes Paket in `node_modules`, auch die Hunderte, die du nie direkt
installiert hast.

- **Committe sie.** Ohne sie installiert eine Kollegin (oder die CI), was heute am neuesten ist,
  und „bei mir geht's" beginnt.
- **Bearbeite sie nicht von Hand.** npm schreibt sie.
- **`npm install`** darf sie aktualisieren, innerhalb der Bereiche aus `package.json`.
- **`npm ci`** installiert **genau** das, was darin steht, löscht vorher `node_modules` und
  scheitert, wenn die Lockfile nicht zur `package.json` passt. Das benutzen CI und Containerfile.

## Ein Paket hinzufügen — das Muster jedes Kapitels

```bash
npm install vue-router      # oder -D für ein Build-Werkzeug
```

1. npm sucht eine Version innerhalb der neuesten Hauptversion, lädt sie nach `node_modules`,
   trägt einen Eintrag `^…` in die `package.json` ein und hält den ganzen Baum in der Lockfile
   fest.
2. `git diff package.json` zeigt eine neue Zeile. `git diff --stat package-lock.json` zeigt, wie
   viel mitgekommen ist — oft überraschend viel.
3. Verdrahten: Ein Vite-Plugin kommt in `plugins` in `vite.config.ts`, ein Vue-Plugin in
   `app.use(…)` in `main.ts`.

Entfernen geht genauso rückwärts: `npm uninstall x`.

## Wenn `npm install` verweigert: `ERESOLVE`

Manche Pakete deklarieren **Peer-Dependencies**: „Ich funktioniere mit `eslint` 9 — bring es
selbst mit." Wollen zwei Pakete unverträgliche Versionen desselben Peers, hält npm mit
`ERESOLVE` an und gibt beide Seiten des Konflikts aus.

- **Saubere Lösung:** Lies die beiden Zeilen, die sich widersprechen, und bring die Versionen
  zusammen — meist, indem du ein Paket auf eine Version festlegst, deren Peer-Bereich passt. Eine
  Zeit lang mussten `oxlint` und `eslint-plugin-oxlint` auf derselben Minor-Version stehen — so
  ein Fall.
- **Schnelle Lösung:** `npm install --legacy-peer-deps`. Das überspringt die Peer-Prüfung für
  **alle** Pakete, nicht nur für das kaputte — der nächste echte Konflikt fällt nicht auf.

Konflikte wie dieser sind in frisch erzeugten Projekten normal, nicht dein Fehler.

## Stolperfallen

| Symptom | Ursache |
| --- | --- |
| `vite: command not found` im Terminal | Programme liegen in `node_modules/.bin`; nimm `npm run dev` oder `npx vite` |
| Ein Typfehler im Browser? Nie. | Vite prüft keine Typen — führ `npm run type-check` aus |
| `Cannot find module '@/…'` im Editor, aber die App läuft | Alias nur in `vite.config.ts` deklariert, `paths` fehlt in `tsconfig.app.json` |
| `npm ci` scheitert mit „lock file out of sync" | `package.json` von Hand geändert, ohne danach `npm install` |
| Eine Kollegin bekommt andere Versionen | `package-lock.json` nicht committet |
| `import.meta.env.API_URL` ist `undefined` | nur `VITE_*`-Variablen erreichen den Browser |

## Selbstcheck

- [ ] Du kannst `/` → `index.html` → `main.ts` → `App.vue` ohne Nachschauen nachzeichnen
- [ ] Du weißt, warum es drei `tsconfig`-Dateien gibt und welche `vite.config.ts` prüft
- [ ] Du kannst sagen, was `^` und `~` für eine gegebene Version akzeptieren
- [ ] Du weißt, wann `npm ci` statt `npm install` dran ist
- [ ] Nach einer Installation schaust du dir den Diff der `package.json` an — und weißt, was er
      bedeutet

## In der Referenz

- [`steps/00-scaffold/`](../../../steps/00-scaffold/) — der Stand, den diese Seite beschreibt
- `reference/package.json` — die fertige Liste der Abhängigkeiten nach Kapitel 21
- `reference/tsconfig.*.json` — vier Projekte, auch das für die Tests
