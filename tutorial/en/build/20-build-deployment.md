# Chapter 20 — Build and deploy

> **Time:** about 1–1.5 h
> **Concepts:** [Build and deployment](../concepts/14-build-deployment.md)

## Where you stand

The app runs in the dev server and is tested. You've never shipped anything yet — and the dev
server is not a web server.

## What's new

A production build, a container with nginx, and a CI that checks both.

```mermaid
flowchart LR
  Src["src/"] -->|vite build| Dist["dist/<br/>index.html + chunks"]
  Dist -->|COPY| Image["Container<br/>nginx"]
  Image --> Serve["Port 8080"]
  CI["+ CI workflow"] -.->|type-check · lint · test · build| Dist
```

## The path

1. **Split the build script.** create-vite gave you `"build": "vue-tsc -b && vite build"` —
   type-check, then build, one after the other. Replace it with two scripts:

   ```json
   "build": "run-p type-check \"build-only {@}\" --",
   "build-only": "vite build",
   ```

   `run-p` (from `npm-run-all2`, there since chapter 02) runs both **in parallel** and fails if
   either fails. `{@}` passes arguments through: `npm run build -- --mode staging` reaches
   `vite build`.

   Then run `npm run build` and look at the output. Look inside `dist/assets/` — you'll see the individual
   chunks for the views, produced by the `() => import(...)` from
   [chapter 06](06-router-two-views.md).

2. **`npm run preview`** — that's the state real users get. Click all the way through it once.
   This is usually where you notice what only worked in dev mode: missing assets, absolute
   paths, a `console.log` that shouldn't be there.

3. **The `Containerfile` in two stages**, plus a `.containerignore` that keeps `node_modules`,
   `dist`, `.git` and friends out of the build context. Node to build first, then a lean image that only copies
   in `dist/`. Skip that split and you drag `node_modules` into production.

4. **`nginx.conf` — and the rule without which an SPA is broken:**

   ```nginx
   location / {
     try_files $uri $uri/ /index.html;
   }
   ```

   Without it, visiting `/lecturer/subjects/f01` directly gives a 404 — that file genuinely
   doesn't exist. The router needs to get the path, not the filesystem lookup.

5. **Set caching correctly:** the files in `assets/` carry a hash in their name and can be
   cached for a long time; `index.html` must **not** be, or returning visitors get stuck on
   the old app forever.

6. **CI:** `.github/workflows/ci.yml` runs `lint`, `type-check`, `test:unit`, `build` on every
   push — in that order, so the fastest check fails first. One extra step after `lint`:
   `git diff --exit-code`. Your `lint` script runs with `--fix`; in CI a fix means the commit
   wasn't clean, and that should go red rather than pass silently. The workflow is for GitHub;
   other platforms look different but run the same four commands.

7. **Actually start it once** — on your machine, outside the dev container:

   ```bash
   podman build -t my-gradebook .
   ```

   ```bash
   podman run --rm -p 8080:80 my-gradebook
   ```

   Open `http://localhost:8080`, and don't forget to visit a deep URL like
   `http://localhost:8080/lecturer/subjects/f03` directly.

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| No backend, everything in the browser | that's the project's scope | — |
| No environment variables | there's nothing to configure | — |
| No deployment target | starting the container is proof enough | — |

## Review

- [ ] `npm run build` runs through and aborts on a type error
- [ ] `dist/assets/` holds several JS files, not one big one
- [ ] `npm run preview` behaves like the dev server
- [ ] In the container: visiting `/lecturer/subjects/f01` directly serves the app, not a 404
- [ ] Reloading on a deep URL works
- [ ] `index.html` is **not** cached for long, per the response headers
- [ ] CI goes red when you break a test

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "build: production build and container with nginx"
```

## Further reading

- [Concepts: Build and deployment](../concepts/14-build-deployment.md) — build, Containerfile, nginx, CI
- `reference/Containerfile`, `reference/nginx.conf`

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/20-build-deployment/`](../../../steps/20-build-deployment/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/20-build-deployment
```

**5 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.github/
  workflows/
    ci.yml  ★ new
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
.containerignore  ★ new
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
Containerfile  ★ new
eslint.config.ts
index.html
nginx.conf  ★ new
package-lock.json  (generated)
package.json  ✎ changed
tsconfig.app.json
tsconfig.json
tsconfig.node.json
tsconfig.vitest.json
vite.config.ts
vitest.config.ts
vitest.setup.ts
```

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

<details><summary><code>package.json</code> — changed</summary>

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
