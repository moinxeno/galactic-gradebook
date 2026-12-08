# 16 — Project anatomy and npm

> **Time:** about 45 minutes · come back whenever a chapter installs a package

## Goal

You know what each file the scaffold created is for, how a request for `/` turns into a running
Vue app, and what happens to `package.json` and `package-lock.json` when you install something.
When `npm install` complains, you can read the complaint.

---

## The files after chapter 00

```
index.html            the page the browser loads — the entry point, not main.ts
src/
  main.ts             creates the Vue app and mounts it into index.html
  App.vue             the root component
  assets/main.css     global CSS (Tailwind's @import)
public/
  favicon.svg         copied to dist/ unchanged, served at /favicon.svg
vite.config.ts        plugins and dev-server settings
tsconfig.json         a hub that only points at the two below
tsconfig.app.json     TypeScript rules for src/ (runs in the browser)
tsconfig.node.json    TypeScript rules for vite.config.ts (runs in Node)
package.json          name, scripts, dependencies
package-lock.json     the exact versions npm installed — generated, but committed
.gitignore            node_modules, dist, editor files
.vscode/extensions.json   recommends the Vue extension when someone opens the folder
```

## From `index.html` to a running app

```mermaid
flowchart LR
  B["browser requests /"] --> H["index.html"]
  H -->|"&lt;script type=module src=/src/main.ts&gt;"| M["main.ts"]
  M -->|"createApp(App)"| A["App.vue"]
  A -->|".mount('#app')"| D["&lt;div id=app&gt; in index.html"]
```

1. **`index.html` is the entry point.** Unlike many older setups it sits at the project root,
   not in `public/`, and Vite treats it as source: it follows the `<script type="module">` tag.
2. **`main.ts`** imports the global CSS, creates the app with `createApp(App)`, and mounts it
   into `<div id="app">`. Later chapters add `app.use(router)`, `app.use(createPinia())` and
   `app.use(i18n)` here — plugins are registered **before** `mount`.
3. **`App.vue`** is the root of the component tree. Everything visible hangs below it.

### What Vite does in development — and in the build

| | `npm run dev` | `npm run build` |
| --- | --- | --- |
| What the browser gets | your source files, one ES module per request, transformed on demand (`.vue` → JS, TS → JS) | a few bundled, minified files in `dist/assets/` with a hash in the name |
| Start time | milliseconds, regardless of project size | seconds |
| Type checking | **none** — Vite strips types without checking them | `vue-tsc -b` runs first and stops the build on an error |

The second row of the last column is why `type-check` exists as its own script: in dev a type
error shows up in your editor, never in the browser.

### `import.meta.env`

Vite replaces `import.meta.env.MODE`, `.DEV`, `.PROD` and your own `VITE_*` variables (from a
`.env` file) at build time. Only variables starting with `VITE_` reach the browser — a guard
against shipping secrets by accident. The types for it come from `"types": ["vite/client"]` in
`tsconfig.app.json`; the same line teaches TypeScript that `import logo from './logo.svg'` is
a string.

## Three `tsconfig` files

The code in `src/` runs in the browser; `vite.config.ts` runs in Node. They need different
rules — `document` exists in one, `process` in the other. Hence:

- **`tsconfig.app.json`** — `extends` `@vue/tsconfig/tsconfig.dom.json` (strict mode, DOM
  types), includes `src/**`.
- **`tsconfig.node.json`** — Node types, includes `vite.config.ts` (later also
  `vitest.config.ts`).
- **`tsconfig.json`** — `"files": []` and two `references`. It checks nothing itself; it tells
  `vue-tsc --build` which projects exist. Chapter 19 adds a third reference for the tests.

`vue-tsc --build` (or `-b`) walks the references and caches results in
`node_modules/.tmp/*.tsbuildinfo`, so the second run is fast.

One option you'll meet in chapter 04: a path alias like `@/` has to be declared **twice** —
in `vite.config.ts` (so the bundler resolves it) and in `tsconfig.app.json` under `paths`
(so the type checker does). They're two separate tools that don't read each other's config.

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

- **`private: true`** — `npm publish` refuses. An app isn't a library.
- **`type: "module"`** — `.js` files in this project are ES modules (`import`, not `require`).
- **`scripts`** — `npm run <name>`. Inside a script, binaries from `node_modules/.bin` are on
  the `PATH`, which is why `vite` works there but not in a bare terminal.

### `dependencies` vs. `devDependencies`

| | Ends up in the browser bundle? | Examples here |
| --- | --- | --- |
| `dependencies` (`npm install x`) | yes, if imported | `vue`, `vue-router`, `pinia`, `vue-i18n` |
| `devDependencies` (`npm install -D x`) | no — only needed to build, check or test | `vite`, `typescript`, `vue-tsc`, `tailwindcss`, `eslint`, `vitest` |

For an app that gets bundled, the split is mostly documentation — the bundler only includes
what is imported either way. It still matters: it tells the reader what the app *is* made of,
and a production `npm ci --omit=dev` skips the dev half.

### Version ranges

| Written | Accepts | Meaning |
| --- | --- | --- |
| `^3.5.46` | `>=3.5.46 <4.0.0` | new features and fixes, no breaking changes — the npm default |
| `~6.0.3` | `>=6.0.3 <6.1.0` | fixes only — used for TypeScript, which can break things in minor versions |
| `3.5.46` | exactly that | pinned |

This rests on **semver**: `MAJOR.MINOR.PATCH`, and only a major bump may break you. It's a
promise by the package author, not a guarantee.

## `package-lock.json`

`package.json` says "any 3.x from 3.5.46 on". The lockfile says "3.5.46 exactly, from this URL,
with this checksum" — for every package in `node_modules`, including the hundreds you never
installed directly.

- **Commit it.** Without it, a colleague (or the CI) installs whatever is newest today, and
  "works on my machine" begins.
- **Don't edit it by hand.** npm writes it.
- **`npm install`** may update it, within the ranges of `package.json`.
- **`npm ci`** installs **exactly** what's in it, deletes `node_modules` first, and fails if
  the lockfile doesn't match `package.json`. That's what CI and the Containerfile use.

## Adding a package — the pattern of every chapter

```bash
npm install vue-router      # or -D for a build tool
```

1. npm resolves a version within the newest major, downloads it into `node_modules`, adds a
   `^…` entry to `package.json`, and records the whole tree in the lockfile.
2. `git diff package.json` shows one new line. `git diff --stat package-lock.json` shows how
   much came along with it — often surprisingly much.
3. Wire it up: a Vite plugin goes into `plugins` in `vite.config.ts`, a Vue plugin into
   `app.use(…)` in `main.ts`.

Removing works the same way backwards: `npm uninstall x`.

## When `npm install` refuses: `ERESOLVE`

Some packages declare **peer dependencies**: "I work with `eslint` 9 — bring your own." If two
packages want incompatible versions of the same peer, npm stops with `ERESOLVE` and prints both
sides of the conflict.

- **Clean fix:** read the two lines that disagree and bring the versions together — usually by
  pinning one package to a version whose peer range fits. For a while `oxlint` and
  `eslint-plugin-oxlint` had to be kept on the same minor version — that kind of case.
- **Quick fix:** `npm install --legacy-peer-deps`. It skips the peer check for **all** packages,
  not just the broken one — the next real conflict goes unnoticed.

Conflicts like this in freshly generated projects are normal, not your mistake.

## Pitfalls

| Symptom | Cause |
| --- | --- |
| `vite: command not found` in the terminal | binaries live in `node_modules/.bin`; use `npm run dev` or `npx vite` |
| A type error in the browser? Never. | Vite doesn't type-check — run `npm run type-check` |
| `Cannot find module '@/…'` in the editor, but the app runs | alias declared in `vite.config.ts` only, `paths` missing in `tsconfig.app.json` |
| `npm ci` fails with "lock file out of sync" | `package.json` was edited by hand without `npm install` afterwards |
| A colleague gets different versions | `package-lock.json` not committed |
| `import.meta.env.API_URL` is `undefined` | only `VITE_*` variables reach the browser |

## Self-check

- [ ] You can trace `/` → `index.html` → `main.ts` → `App.vue` without looking
- [ ] You know why there are three `tsconfig` files, and which one checks `vite.config.ts`
- [ ] You can say what `^` and `~` accept for a given version
- [ ] You know when to use `npm ci` instead of `npm install`
- [ ] After installing a package you look at the diff of `package.json` — and know what it means

## In the reference

- [`steps/00-scaffold/`](../../../steps/00-scaffold/) — the state this page describes
- `reference/package.json` — the finished list of dependencies after chapter 21
- `reference/tsconfig.*.json` — four projects, including the one for tests
