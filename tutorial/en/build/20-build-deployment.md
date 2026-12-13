# Chapter 20 — Build and deploy

> **Time:** about 1–1.5 h
> **Concepts:** [Build and deployment](../concepts/14-build-deployment.md)

## Where you stand

The app runs in the development server and is tested. You have not shipped anything yet, and the
development server is not meant to be used as a web server for real visitors.

## What's new

You create a production build, put it into a container with the web server nginx, and add a CI pipeline
that checks both.

```mermaid
flowchart LR
  Src["src/"] -->|vite build| Dist["dist/<br/>index.html + chunks"]
  Dist -->|COPY| Image["Container<br/>nginx"]
  Image --> Serve["Port 8080"]
  CI["+ CI workflow"] -.->|type-check · lint · test · build| Dist
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 20` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 20 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Split the build script.** create-vite gave you `"build": "vue-tsc -b && vite build"`, which checks
   the types and then builds, one after the other. In the `scripts` section of `package.json`, replace it with two scripts:

   **✎ `package.json`** — changed
   <!-- from: tutorial/steps/20-build-deployment/package.json -->
   ```json
     "scripts": {
       "dev": "vite",
   "build": "run-p type-check \"build-only {@}\" --",
   "build-only": "vite build",
   ```

   `run-p` comes from `npm-run-all2`, which you installed in chapter 02. It runs both tasks **in
   parallel** and fails if either of them fails, which saves time. The placeholder `{@}` passes arguments
   on, so that `npm run build -- --mode staging` reaches `vite build`.

   Now run `npm run build` and look into `dist/assets/`. You will find a separate file for each view,
   which is the result of the `() => import(...)` from [chapter 06](06-router-two-views.md).

2. **Run `npm run preview`.** This shows the version that real users receive, so click through all of it
   once. This is where you usually discover things that only worked in development, such as missing
   assets, absolute paths or a `console.log` that should not be there.

3. **Write a `Containerfile` with two stages,** and a `.containerignore` that keeps `node_modules`,
   `dist`, `.git` and similar folders out of the build. The first stage uses Node to build the app, and
   the second is a small image that only receives the contents of `dist/`. Without this separation you would ship `node_modules` to production.

   `Containerfile`:

   **★ `Containerfile`** — new file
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

   **★ `.containerignore`** — new file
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

4. **Configure `nginx.conf`, including the rule without which a single-page app is broken:**

   `nginx.conf`:

   **★ `nginx.conf`** — new file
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

   Without it, opening `/lecturer/subjects/f01` directly gives a "404 Not Found", because no such file
   exists on the server. Only the router in the browser knows this address, so the server has to answer
   with the app and let the router take over.

5. **Set up caching correctly.** The files in `assets/` have a hash of their content in the name, so they
   can be cached for a long time: if the content changes, the name changes too. `index.html` must **not**
   be cached, because it points to those files, and returning visitors would otherwise be stuck on the
   old version.

6. **Add a CI pipeline.** The file `.github/workflows/ci.yml` runs `lint`, `type-check`, `test:unit` and
   `build` on every push, in that order, so that the fastest check fails first. There is one extra step
   after `lint`, namely `git diff --exit-code`. Your `lint` script runs with `--fix`, so if it changed
   anything in CI, the commit was not clean, and the pipeline should fail rather than pass silently. The
   workflow is written for GitHub. Other platforms look different but run the same commands. `.github/workflows/ci.yml`:

   **★ `.github/workflows/ci.yml`** — new file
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

7. **Start the result once for real,** on your machine and outside the dev container. First build the
   image:

   ```bash
   podman build -t my-gradebook .
   ```

   Then run it:

   ```bash
   podman run --rm -p 8080:80 my-gradebook
   ```

   Open `http://localhost:8080`, and remember to open a deep address such as
   `http://localhost:8080/lecturer/subjects/f03` directly as well.

   **Try it:** remove the line `try_files $uri $uri/ /index.html;` from `nginx.conf`, build the image again and
   open `http://localhost:8080/lecturer/subjects/f03` directly. You get the 404 of step 4. Put the line back.

## What's still simplified

The deployment covers the essentials.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| There is no backend, and everything happens in the browser. | That is the scope of this project. | — |
| There are no environment variables. | There is nothing to configure. | — |
| There is no target to deploy to. | Starting the container is proof enough. | — |

## Review

Before you continue, check that your build behaves as follows.

- [ ] `npm run build` completes, and it stops if there is a type error.
- [ ] `dist/assets/` contains several JavaScript files rather than one large one.
- [ ] `npm run preview` behaves like the development server.
- [ ] In the container, opening `/lecturer/subjects/f01` directly shows the app and not a 404.
- [ ] Reloading on such a deep address works.
- [ ] According to the response headers, `index.html` is **not** cached for a long time.
- [ ] The CI pipeline fails when you break a test.
- [ ] `npm run build` runs without warnings, and its CSS is a few dozen kilobytes, not several
      hundred.
- [ ] The image is smaller than 100 MB and contains no `node_modules`.
- [ ] The files under `/assets/` answer with `max-age=31536000, immutable`.

## Commit

Your app can now be shipped, so save this state.

```bash
git add -A && git commit -m "build: production build and container with nginx"
```

## Further reading

- [Concepts: Build and deployment](../concepts/14-build-deployment.md) covers the build, the
  Containerfile, nginx and CI.
- `reference/Containerfile` and `reference/nginx.conf` show the finished files.
- [How-to: Run the production image](../how-to/run-the-production-image.md) and [Set up CI](../how-to/set-up-ci.md).

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/20-build-deployment/`](../../steps/20-build-deployment/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 20
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/20-build-deployment
```

**5 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.github/
  workflows/
    ci.yml .......................     ★ new
.vscode/
  extensions.json
public/
  backgrounds/
    empire.jpg  (binary)
    jedi.jpg  (binary)
    rebels.jpg  (binary)
    sith.jpg  (binary)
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
.containerignore .................     ★ new
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
Containerfile ....................     ★ new
eslint.config.ts
index.html
nginx.conf .......................     ★ new
package-lock.json  (generated)
package.json ..................... ✎ changed
tsconfig.app.json
tsconfig.json
tsconfig.node.json
tsconfig.vitest.json
vite.config.ts
vitest.config.ts
vitest.setup.ts
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details><summary><code>.github/workflows/ci.yml</code> — new</summary>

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

<details><summary><code>.containerignore</code> — new</summary>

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

<details><summary><code>Containerfile</code> — new</summary>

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

<details><summary><code>nginx.conf</code> — new</summary>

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

<details open><summary><code>package.json</code> — changed</summary>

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
