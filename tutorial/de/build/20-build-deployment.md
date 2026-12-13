# Kapitel 20 — Bauen und ausliefern

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Build und Deployment](../concepts/14-build-deployment.md)

## Wo du stehst

Die App läuft im Entwicklungsserver und ist getestet. Ausgeliefert hast du noch nichts, und der
Entwicklungsserver ist nicht dafür gedacht, echten Besuchenden als Webserver zu dienen.

## Was dazukommt

Du erzeugst einen Produktions-Build, steckst ihn in einen Container mit dem Webserver nginx und ergänzt
eine CI-Pipeline, die beides prüft.

```mermaid
flowchart LR
  Src["src/"] -->|vite build| Dist["dist/<br/>index.html + Chunks"]
  Dist -->|COPY| Image["Container<br/>nginx"]
  Image --> Serve["Port 8080"]
  CI["+ CI-Workflow"] -.->|type-check · lint · test · build| Dist
```

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 20` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 20 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Teile das Build-Skript auf.** create-vite hat dir `"build": "vue-tsc -b && vite build"` gegeben, das
   erst die Typen prüft und dann baut, eines nach dem anderen. Ersetze es im Abschnitt `scripts` von `package.json` durch zwei Skripte:

   **✎ `package.json`** — geändert
   <!-- from: tutorial/steps/20-build-deployment/package.json -->
   ```json
     "scripts": {
       "dev": "vite",
   "build": "run-p type-check \"build-only {@}\" --",
   "build-only": "vite build",
   ```

   `run-p` stammt aus `npm-run-all2`, das du in Kapitel 02 installiert hast. Es führt beide Aufgaben
   **parallel** aus und schlägt fehl, wenn eine davon fehlschlägt, was Zeit spart. Der Platzhalter `{@}`
   reicht Argumente weiter, sodass `npm run build -- --mode staging` bei `vite build` ankommt.

   Führe nun `npm run build` aus und sieh dir `dist/assets/` an. Du findest für jede View eine eigene Datei,
   das Ergebnis des `() => import(...)` aus [Kapitel 06](06-router-two-views.md).

2. **Führe `npm run preview` aus.** Das zeigt die Fassung, die echte Nutzende bekommen, klicke sie also
   einmal vollständig durch. Hier entdeckt man meist Dinge, die nur in der Entwicklung funktioniert haben,
   etwa fehlende Assets, absolute Pfade oder ein `console.log`, das dort nicht hingehört.

3. **Schreibe ein `Containerfile` mit zwei Stufen** und eine `.containerignore`, die `node_modules`,
   `dist`, `.git` und ähnliche Ordner aus dem Build heraushält. Die erste Stufe baut die App mit Node, die
   zweite ist ein kleines Image, das nur den Inhalt von `dist/` bekommt. Ohne diese Trennung würdest du
   `node_modules` mit in die Produktion ausliefern.

   `Containerfile`:

   **★ `Containerfile`** — neue Datei
   <!-- from: tutorial/steps/20-build-deployment/Containerfile -->
   ```dockerfile
   # A multi-stage build: the heavy Node image builds, the lean nginx image serves.
   # Only the second stage ends up in the result - node_modules and the sources stay out.

   FROM docker.io/library/node:24-alpine AS build
   WORKDIR /app

   # Copy the manifests first, on their own. If only the sources change, the
   # npm ci layer stays cached and the install is skipped.
   COPY package.json package-lock.json ./
   RUN npm ci

   COPY . .
   RUN npm run build

   FROM docker.io/library/nginx:1.29-alpine AS runtime
   COPY --from=build /app/dist /usr/share/nginx/html
   COPY nginx.conf /etc/nginx/conf.d/default.conf

   EXPOSE 80
   ```

   `.containerignore`:

   **★ `.containerignore`** — neue Datei
   <!-- from: tutorial/steps/20-build-deployment/.containerignore -->
   ```gitignore
   node_modules
   dist
   coverage
   .git
   .devcontainer
   .vscode
   *.md
   ```

4. **Richte `nginx.conf` ein, einschließlich der Regel, ohne die eine Single-Page-App kaputt ist:**

   `nginx.conf`:

   **★ `nginx.conf`** — neue Datei
   <!-- from: tutorial/steps/20-build-deployment/nginx.conf -->
   ```nginx
   server {
       listen 80;
       server_name _;
       root /usr/share/nginx/html;

       # The SPA fallback. Without it nginx answers a direct visit to
       # /lecturer/subjects/f03 with a 404: there is no such file, only the router
       # in the browser knows the route. So try_files hands everything unknown to
       # index.html, and the router takes over there.
       location / {
           try_files $uri $uri/ /index.html;
       }

       # Built assets carry a hash in their name and never change - they may be
       # cached for good.
       location /assets/ {
           # Only ONE Cache-Control header. `expires 1y` would add a second one,
           # and two contradicting headers are hard to debug.
           add_header Cache-Control "public, max-age=31536000, immutable";
       }

       # index.html on the other hand must NOT be cached: it points at the hashed
       # files. Were it cached, users would keep seeing the old app after a deploy.
       location = /index.html {
           add_header Cache-Control "no-cache";
       }

       gzip on;
       gzip_types text/css application/javascript application/json image/svg+xml;
       gzip_min_length 1024;
   }
   ```

   Ohne sie liefert der direkte Aufruf von `/lecturer/subjects/f01` ein „404 Not Found", weil es auf dem
   Server keine solche Datei gibt. Nur der Router im Browser kennt diese Adresse, der Server muss also mit
   der App antworten und den Router übernehmen lassen.

5. **Stelle das Caching richtig ein.** Die Dateien in `assets/` tragen einen Hash ihres Inhalts im Namen und
   dürfen deshalb lange zwischengespeichert werden: Ändert sich der Inhalt, ändert sich auch der Name.
   `index.html` darf **nicht** zwischengespeichert werden, weil sie auf diese Dateien verweist und
   wiederkehrende Besuchende sonst auf der alten Fassung hängen blieben.

6. **Ergänze eine CI-Pipeline.** Die Datei `.github/workflows/ci.yml` führt bei jedem Push `lint`,
   `type-check`, `test:unit` und `build` aus, in dieser Reihenfolge, damit die schnellste Prüfung zuerst
   fehlschlägt. Nach `lint` gibt es einen zusätzlichen Schritt, nämlich `git diff --exit-code`. Dein
   `lint`-Skript läuft mit `--fix`; hat es in der CI etwas geändert, war der Commit nicht sauber, und die
   Pipeline soll fehlschlagen, statt still durchzulaufen. Der Workflow ist für GitHub geschrieben. Andere
   Plattformen sehen anders aus, führen aber dieselben Befehle aus. `.github/workflows/ci.yml`:

   **★ `.github/workflows/ci.yml`** — neue Datei
   <!-- from: tutorial/steps/20-build-deployment/.github/workflows/ci.yml -->
   ```yaml
   # Runs the same checks as your machine on every push and pull request.
   # GitHub only picks this file up at the repository root - in your own
   # my-gradebook repository, that's exactly where it is.
   name: CI
   on: [push, pull_request]

   jobs:
     check:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: '24'
             # Caches ~/.npm keyed on package-lock.json - saves half the time.
             cache: npm
         - run: npm ci
         # Fastest first: lint fails in seconds, the build takes longest.
         - run: npm run lint
         # `lint` runs with --fix. If that changed anything, the commit wasn't clean.
         - run: git diff --exit-code
         - run: npm run type-check
         - run: npm run test:unit
         - run: npm run build
   ```

7. **Starte das Ergebnis einmal wirklich,** auf deinem Rechner und außerhalb des DevContainers. Baue zuerst
   das Image:

   ```bash
   podman build -t my-gradebook .
   ```

   Starte es dann:

   ```bash
   podman run --rm -p 8080:80 my-gradebook
   ```

   Öffne `http://localhost:8080` und denke daran, auch eine tiefe Adresse wie
   `http://localhost:8080/lecturer/subjects/f03` direkt aufzurufen.

   **Probier's aus:** Entferne die Zeile `try_files $uri $uri/ /index.html;` aus `nginx.conf`, baue das Image neu
   und rufe `http://localhost:8080/lecturer/subjects/f03` direkt auf. Du bekommst das 404 aus Schritt 4. Setze die
   Zeile wieder ein.

## Was noch vereinfacht ist

Das Deployment deckt das Wesentliche ab.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Es gibt kein Backend, alles passiert im Browser. | Das ist der Umfang dieses Projekts. | — |
| Es gibt keine Umgebungsvariablen. | Es gibt nichts zu konfigurieren. | — |
| Es gibt kein Ziel, auf das ausgeliefert wird. | Den Container zu starten ist Nachweis genug. | — |

## Review

Bevor du weitermachst, prüfe, ob sich dein Build so verhält.

- [ ] `npm run build` läuft durch und bricht bei einem Typfehler ab.
- [ ] `dist/assets/` enthält mehrere JavaScript-Dateien statt einer großen.
- [ ] `npm run preview` verhält sich wie der Entwicklungsserver.
- [ ] Im Container zeigt der direkte Aufruf von `/lecturer/subjects/f01` die App und keinen 404.
- [ ] Ein Neuladen auf einer solchen tiefen Adresse funktioniert.
- [ ] Laut den Antwort-Headern wird `index.html` **nicht** lange zwischengespeichert.
- [ ] Die CI-Pipeline schlägt fehl, wenn du einen Test kaputt machst.
- [ ] `npm run build` läuft ohne Warnungen, und das CSS ist ein paar Dutzend Kilobyte groß, nicht mehrere
      hundert.
- [ ] Das Image ist kleiner als 100 MB und enthält keine `node_modules`.
- [ ] Die Dateien unter `/assets/` antworten mit `max-age=31536000, immutable`.

## Commit

Deine App lässt sich nun ausliefern. Sichere diesen Stand.

```bash
git add -A && git commit -m "build: production build and container with nginx"
```

## Zum Nachlesen

- [Konzepte: Build und Deployment](../concepts/14-build-deployment.md) behandelt den Build, das
  Containerfile, nginx und CI.
- `reference/Containerfile` und `reference/nginx.conf` zeigen die fertigen Dateien.
- [How-to: Das Produktions-Image ausführen](../how-to/run-the-production-image.md) und [CI einrichten](../how-to/set-up-ci.md).

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/20-build-deployment/`](../../steps/20-build-deployment/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 20
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/20-build-deployment
```

**5 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.github/
  workflows/
    ci.yml .......................      ★ neu
.vscode/
  extensions.json
public/
  backgrounds/
    empire.jpg  (binär)
    jedi.jpg  (binär)
    rebels.jpg  (binär)
    sith.jpg  (binär)
  favicon.svg
src/
  assets/
    main.css
  components/
    __tests__/
      BaseDialog.spec.ts
      GradeInput.spec.ts
    base/
      BaseBadge.vue
      BaseButton.vue
      BaseCard.vue
      BaseDialog.vue
      BaseInput.vue
      BaseTable.vue
      EmptyState.vue
    emblems/
      EmpireEmblem.vue
      JediEmblem.vue
      RebelEmblem.vue
      SithEmblem.vue
    AcademyBanner.vue
    AcademyEmblem.vue
    AppNav.vue
    GradeBadge.vue
    GradeDistributionChart.vue
    GradeInput.vue
    StatTile.vue
  composables/
    __tests__/
      useAcademyTheme.spec.ts
      useGradeStats.spec.ts
    useAcademyTheme.ts
    useGradeStats.ts
    useLocalStorage.ts
    useRandomGrades.ts
  data/
    __tests__/
      academies.spec.ts
    academies.ts
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    __tests__/
      collection.spec.ts
      grades.spec.ts
      strings.spec.ts
    collection.ts
    grades.ts
    strings.ts
  router/
    index.ts
  stores/
    __tests__/
      auth.spec.ts
    auth.ts
    grades.ts
  types/
    domain.ts
  views/
    __tests__/
      GradeEntryView.spec.ts
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    student/
      DashboardView.vue
      SubjectMirrorView.vue
    LoginView.vue
    NotFoundView.vue
  App.vue
  main.ts
.containerignore .................      ★ neu
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
Containerfile ....................      ★ neu
eslint.config.ts
index.html
nginx.conf .......................      ★ neu
package-lock.json  (generiert)
package.json ..................... ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json
tsconfig.vitest.json
vite.config.ts
vitest.config.ts
vitest.setup.ts
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details><summary><code>.github/workflows/ci.yml</code> — neu</summary>

```yaml
# Runs the same checks as your machine on every push and pull request.
# GitHub only picks this file up at the repository root - in your own
# my-gradebook repository, that's exactly where it is.
name: CI
on: [push, pull_request]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          # Caches ~/.npm keyed on package-lock.json - saves half the time.
          cache: npm
      - run: npm ci
      # Fastest first: lint fails in seconds, the build takes longest.
      - run: npm run lint
      # `lint` runs with --fix. If that changed anything, the commit wasn't clean.
      - run: git diff --exit-code
      - run: npm run type-check
      - run: npm run test:unit
      - run: npm run build
```

</details>

<details><summary><code>.containerignore</code> — neu</summary>

```gitignore
node_modules
dist
coverage
.git
.devcontainer
.vscode
*.md
```

</details>

<details><summary><code>Containerfile</code> — neu</summary>

```dockerfile
# A multi-stage build: the heavy Node image builds, the lean nginx image serves.
# Only the second stage ends up in the result - node_modules and the sources stay out.

FROM docker.io/library/node:24-alpine AS build
WORKDIR /app

# Copy the manifests first, on their own. If only the sources change, the
# npm ci layer stays cached and the install is skipped.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM docker.io/library/nginx:1.29-alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
```

</details>

<details><summary><code>nginx.conf</code> — neu</summary>

```nginx
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;

    # The SPA fallback. Without it nginx answers a direct visit to
    # /lecturer/subjects/f03 with a 404: there is no such file, only the router
    # in the browser knows the route. So try_files hands everything unknown to
    # index.html, and the router takes over there.
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Built assets carry a hash in their name and never change - they may be
    # cached for good.
    location /assets/ {
        # Only ONE Cache-Control header. `expires 1y` would add a second one,
        # and two contradicting headers are hard to debug.
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # index.html on the other hand must NOT be cached: it points at the hashed
    # files. Were it cached, users would keep seeing the old app after a deploy.
    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;
}
```

</details>

<details open><summary><code>package.json</code> — geändert</summary>

```diff
 {
   "name": "my-gradebook",
   "private": true,
   "version": "0.0.0",
   "type": "module",
   "scripts": {
     "dev": "vite",
-    "build": "vue-tsc -b && vite build",
+    "build": "run-p type-check \"build-only {@}\" --",
+    "build-only": "vite build",
     "preview": "vite preview",
     "type-check": "vue-tsc --build",
     "lint": "run-s \"lint:*\"",
     "lint:oxlint": "oxlint . --fix",
     "lint:eslint": "eslint . --fix --cache",
     "format": "prettier --write --experimental-cli src/",
     "test:unit": "vitest run",
     "test:watch": "vitest"
   },
   "dependencies": {
     "pinia": "^4.1.0",
     "vue": "^3.5.46",
     "vue-router": "^5.6.1"
   },
   "devDependencies": {
     "@tailwindcss/vite": "^4.3.5",
     "@types/jsdom": "^30.0.0",
     "@types/node": "^26.6.6",
     "@vitejs/plugin-vue": "^6.0.11",
     "@vitest/eslint-plugin": "^1.6.28",
     "@vue/eslint-config-typescript": "^14.9.0",
     "@vue/test-utils": "^2.6.0",
     "@vue/tsconfig": "^0.9.1",
     "eslint": "^10.16.0",
     "eslint-config-prettier": "^10.1.9",
     "eslint-plugin-oxlint": "^1.97.0",
     "eslint-plugin-vue": "^10.13.0",
     "jiti": "^2.7.0",
     "jsdom": "^31.0.1",
     "npm-run-all2": "^9.1.0",
     "oxlint": "^1.97.0",
     "prettier": "^3.10.2",
     "tailwindcss": "^4.3.5",
     "typescript": "~6.0.3",
     "vite": "^8.4.0",
     "vite-plugin-vue-devtools": "^8.2.1",
     "vitest": "^5.1.2",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<!-- listing:end -->
