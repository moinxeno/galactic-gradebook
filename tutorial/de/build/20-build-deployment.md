# Kapitel 20 — Bauen und ausliefern

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Build und Deployment](../konzepte/14-build-deployment.md)

## Wo du stehst

Die App läuft im Dev-Server und ist getestet. Ausgeliefert hast du noch nie etwas — und der
Dev-Server ist kein Webserver.

## Was dazukommt

Ein Produktions-Build, ein Container mit nginx und eine CI, die beides prüft.

```mermaid
flowchart LR
  Src["src/"] -->|vite build| Dist["dist/<br/>index.html + Chunks"]
  Dist -->|COPY| Image["Container<br/>nginx"]
  Image --> Serve["Port 8080"]
  CI["+ CI-Workflow"] -.->|type-check · lint · test · build| Dist
```

## Der Weg

1. **Das Build-Script aufteilen.** create-vite hat dir `"build": "vue-tsc -b && vite build"`
   gegeben — erst Typprüfung, dann Build, nacheinander. Ersetze es durch zwei Scripts:

   ```json
   "build": "run-p type-check \"build-only {@}\" --",
   "build-only": "vite build",
   ```

   `run-p` (aus `npm-run-all2`, seit Kapitel 02 da) führt beide **parallel** aus und scheitert,
   wenn eines scheitert. `{@}` reicht Argumente durch: `npm run build -- --mode staging` kommt
   bei `vite build` an.

   Dann führ `npm run build` aus und sieh dir die Ausgabe an. Schau in `dist/assets/` — dort
   siehst du die einzelnen Chunks für die Views, erzeugt durch das `() => import(...)` aus
   [Kapitel 06](06-router-zwei-views.md).

2. **`npm run preview`** — das ist der Stand, den echte Nutzende bekommen. Klick ihn einmal ganz
   durch. Meist merkst du hier, was nur im Dev-Modus funktioniert hat: fehlende Assets, absolute
   Pfade, ein `console.log`, das da nicht hingehört.

3. **Das `Containerfile` in zwei Stufen**, dazu eine `.containerignore`, die `node_modules`,
   `dist`, `.git` und Co. aus dem Build-Kontext heraushält. Erst Node zum Bauen, dann ein
   schlankes Image, das nur `dist/` hineinkopiert. Ohne diese Trennung schleppst du
   `node_modules` in die Produktion.

4. **`nginx.conf` — und die Regel, ohne die eine SPA kaputt ist:**

   ```nginx
   location / {
     try_files $uri $uri/ /index.html;
   }
   ```

   Ohne sie liefert der direkte Aufruf von `/lecturer/subjects/f01` einen 404 — diese Datei gibt
   es tatsächlich nicht. Der Router muss den Pfad bekommen, nicht die Suche im Dateisystem.

5. **Caching richtig setzen:** Die Dateien in `assets/` tragen einen Hash im Namen und dürfen
   lange gecacht werden; `index.html` darf es **nicht**, sonst bleiben Wiederkehrende für immer
   in der alten App hängen.

6. **CI:** `.github/workflows/ci.yml` führt bei jedem Push `lint`, `type-check`, `test:unit`,
   `build` aus — in dieser Reihenfolge, damit die schnellste Prüfung zuerst scheitert. Ein
   zusätzlicher Schritt nach `lint`: `git diff --exit-code`. Dein `lint`-Script läuft mit
   `--fix`; in der CI heißt eine Korrektur, dass der Commit nicht sauber war, und das soll rot
   werden statt still durchzugehen. Der Workflow ist für GitHub; andere Plattformen sehen anders
   aus, führen aber dieselben vier Befehle aus.

7. **Einmal wirklich starten** — auf deinem Rechner, außerhalb des DevContainers:

   ```bash
   podman build -t my-gradebook .
   ```

   ```bash
   podman run --rm -p 8080:80 my-gradebook
   ```

   Öffne `http://localhost:8080` und vergiss nicht, eine tiefe URL wie
   `http://localhost:8080/lecturer/subjects/f03` direkt aufzurufen.

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Kein Backend, alles im Browser | das ist der Rahmen des Projekts | — |
| Keine Umgebungsvariablen | es gibt nichts zu konfigurieren | — |
| Kein Deployment-Ziel | den Container zu starten ist Beweis genug | — |

## Review

- [ ] `npm run build` läuft durch und bricht bei einem Typfehler ab
- [ ] `dist/assets/` enthält mehrere JS-Dateien, nicht eine große
- [ ] `npm run preview` verhält sich wie der Dev-Server
- [ ] Im Container: Der direkte Aufruf von `/lecturer/subjects/f01` liefert die App, keinen 404
- [ ] Ein Reload auf einer tiefen URL funktioniert
- [ ] `index.html` wird laut Response-Headern **nicht** lange gecacht
- [ ] Die CI wird rot, wenn du einen Test kaputt machst

## Commit

Der Stand läuft — sichere ihn, bevor du weitermachst.

```bash
git add -A && git commit -m "build: Produktions-Build und Container mit nginx"
```

## Zum Nachlesen

- [Konzepte: Build und Deployment](../konzepte/14-build-deployment.md) — Build, Containerfile, nginx, CI
- `reference/Containerfile`, `reference/nginx.conf`

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/20-build-deployment/`](../../../steps/20-build-deployment/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/20-build-deployment
```

**5 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.github/
  workflows/
    ci.yml  ★ neu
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
.containerignore  ★ neu
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
Containerfile  ★ neu
eslint.config.ts
index.html
nginx.conf  ★ neu
package-lock.json  (generiert)
package.json  ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json
tsconfig.vitest.json
vite.config.ts
vitest.config.ts
vitest.setup.ts
```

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

<details><summary><code>package.json</code> — geändert</summary>

```json
{
  "name": "my-gradebook",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "run-p type-check \"build-only {@}\" --",
    "build-only": "vite build",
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
