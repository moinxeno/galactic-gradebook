# Chapter 00 — Scaffolding the project

> **Time:** about 45–60 min
> **Concepts:** [Setup](../concepts/00-setup.md), [Project anatomy and npm](../concepts/16-project-anatomy.md)

## Where you stand

Podman runs (`podman machine start`), VS Code has the *Dev Containers* extension, and
`"dev.containers.dockerPath": "podman"` is in your user settings. You do **not** need Node on
your machine.

## What's new

An empty Vue 3 project with Vite and TypeScript, running in a dev container — and Tailwind as the
first package you add yourself. Nothing else: router, store, tests and linters arrive in the
chapter that needs them.

```mermaid
flowchart TD
  html["+ index.html"] --> main["+ src/main.ts<br/>createApp(App)"]
  main --> App["+ src/App.vue"]
  main --> css["+ src/assets/main.css<br/>@import 'tailwindcss'"]
  vite["+ vite.config.ts<br/>vue() + tailwindcss()"] -.serves.-> html
  classDef new stroke-width:3px
  class html,main,App,css,vite new
```

## The path

1. **Create the project folder — next to this repository, not inside it.**

   ```
   ~/projects/nodejs/
     galactic-gradebook/   ← this repository (tutorial + reference), read only
     my-gradebook/         ← your rebuild, its own repository
   ```

   Name it `my-gradebook`. The name becomes the package name in `package.json`, and with the
   same name as the snapshots your `diff` against them stays clean.

2. **Copy the template.** Everything in [`tutorial/vorlagen/`](../../vorlagen/) goes into your
   empty folder — note the dot folder:

   ```bash
   mkdir -p ~/projects/nodejs/my-gradebook
   cp -a ~/projects/nodejs/galactic-gradebook/tutorial/vorlagen/. ~/projects/nodejs/my-gradebook/
   ```

   That's two things: `.devcontainer/` (the container) and `vite.config.ts` (Vite, already set
   up for the container). *Why* each line is there is on the [Setup](../concepts/00-setup.md)
   page — read it while the container builds.

3. **Open the folder in VS Code → command palette → *Dev Containers: Reopen in Container*.**

   The first start takes a few minutes. Watch the log: once the container is up,
   `.devcontainer/post-create.sh` runs and notices there is no `package.json` yet. That's the
   chicken-and-egg problem — you can't scaffold without Node, and you have no Node outside the
   container. So the script scaffolds **inside** the container:

   ```bash
   npx create-vite@9 my-gradebook --template vue-ts --no-interactive
   ```

   It does that in `/tmp` and copies the result over, **without overwriting** anything — your
   `vite.config.ts` from the template wins over the scaffold's plain one. Then `npm install`.
   Start it again any time with `bash .devcontainer/post-create.sh`; with a `package.json` in
   place, it only installs.

4. **Start it.** Terminal in VS Code (that's inside the container):

   ```bash
   npm run dev
   ```

   Open <http://localhost:5173> on your machine. You see the Vite starter page.

5. **Look around before you change anything.** Open `index.html`, `src/main.ts` and
   `src/App.vue`, in that order — that's the path the browser takes.
   [Project anatomy and npm](../concepts/16-project-anatomy.md) walks you through every file
   the scaffold created, including the three `tsconfig` files.

6. **Clean up.** You want a blank canvas:

   ```bash
   rm -r src/components src/assets src/style.css public/icons.svg README.md
   ```

   `public/favicon.svg` stays — the browser tab needs an icon.

7. **Add a `type-check` script.** The scaffold checks types only as part of `build`. You want to
   run that check on its own, so `package.json` gets one more line under `scripts`:

   ```json
   "type-check": "vue-tsc --build"
   ```

8. **Add Tailwind — your first package.** This is the pattern you'll repeat for every library
   from here on: install, plug in, use.

   ```bash
   npm install -D tailwindcss @tailwindcss/vite
   ```

   `-D` puts it under `devDependencies`: Tailwind runs at build time, nothing of it ships as a
   library to the browser. Then two places:

   - `vite.config.ts`: `import tailwindcss from '@tailwindcss/vite'` and
     `plugins: [vue(), tailwindcss()]`
   - a new `src/assets/main.css` with a single line, `@import 'tailwindcss';`

   That's all of Tailwind 4's setup. There is **no** `tailwind.config.js` — if a tutorial
   online creates one, it's for version 3.

9. **Wire it up.** `src/main.ts` imports the CSS instead of the deleted `style.css`, and
   `src/App.vue` becomes a heading. Both are in the listing at the end of this chapter. In
   `index.html` the `<title>` becomes `Galactic Gradebook`.

10. **Create the repository.** From now on every chapter ends with a commit:

    ```bash
    git init
    git add -A && git commit -m "chore: Vue project with Vite, TypeScript and Tailwind"
    ```

    Take a look at `.gitignore` before the first commit — the scaffold already excludes
    `node_modules` and `dist`. Anything that ends up in the history is a pain to remove again.

### Polish

There's nothing to polish yet, but the heading in `App.vue` already carries five Tailwind
classes: `text-3xl font-bold text-slate-800` on the `<h1>`, `mx-auto max-w-3xl p-8` on
`<main>`. If the heading is large and dark grey in the browser, Tailwind works. If it's small
and black, the CSS import or the Vite plugin is missing. What the classes mean:
[Styling and theming](../concepts/12-styling-tailwind.md#tailwind-basics).

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| No formatter, no linter | there's hardly any code to check | [Chapter 02](02-first-component.md) |
| No Vue DevTools | nothing reactive to look at yet | [Chapter 01](01-first-grades.md) |
| No `@/` import alias | everything sits next to `App.vue` | [Chapter 04](04-seed-and-types.md) |
| Router, Pinia, Vitest missing | each comes with its first real use | [06](06-router-two-views.md), [08](08-auth-store.md), [19](19-tests-vitest.md) |

## Review

- [ ] `npm run dev` runs in the container, <http://localhost:5173> shows "Galactic Gradebook"
- [ ] <http://127.0.0.1:5173> answers **too** — otherwise you have two port forwards (see
  [Setup](../concepts/00-setup.md))
- [ ] The heading is large and grey: Tailwind works
- [ ] You change the text in `App.vue`, save, and the browser updates **without** a reload
- [ ] `npm run type-check` and `npm run build` complete
- [ ] A file created in the container belongs to you on the host (`ls -l`)

## Commit

Already done in step 10 — this chapter's commit is the first one.

## Further reading

- [Concepts: Setup](../concepts/00-setup.md) — why a container, why a volume for
  `node_modules`, why `host: '0.0.0.0'` and polling
- [Concepts: Project anatomy and npm](../concepts/16-project-anatomy.md) — what each scaffold
  file does, `dependencies` vs. `devDependencies`, the lockfile, semver ranges

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/00-scaffold/`](../../../steps/00-scaffold/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/00-scaffold
```

**13 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json  ★ new
public/
  favicon.svg  ★ new
src/
  assets/
    main.css  ★ new
  App.vue  ★ new
  main.ts  ★ new
.gitignore  ★ new
index.html  ★ new
package-lock.json  ★ new  (generated)
package.json  ★ new
tsconfig.app.json  ★ new
tsconfig.json  ★ new
tsconfig.node.json  ★ new
vite.config.ts  ★ new
```

<details><summary><code>.vscode/extensions.json</code> — new</summary>

```json
{
  "recommendations": ["Vue.volar"]
}
```

</details>

<details><summary><code>public/favicon.svg</code> — new</summary>

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="46" fill="none" viewBox="0 0 48 46"><path fill="#863bff" d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" style="fill:#863bff;fill:color(display-p3 .5252 .23 1);fill-opacity:1"/><mask id="a" width="48" height="46" x="0" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M25.842 44.938c-.664.844-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.183c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.498 0-3.579-1.842-3.579H1.133c-.92 0-1.456-1.04-.92-1.787L9.91.473c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.578 1.842 3.578h11.377c.943 0 1.473 1.088.89 1.832L25.843 44.94z" style="fill:#000;fill-opacity:1"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#ede6ff" rx="5.508" ry="14.704" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -4.47 31.516)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#ede6ff" rx="10.399" ry="29.851" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -39.328 7.883)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#7e14ff" rx="5.508" ry="30.487" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -25.913 -14.639)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -32.644 -3.334)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -34.34 30.47)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#ede6ff" rx="14.072" ry="22.078" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="rotate(93.35 24.506 48.493)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx=".387" cy="8.972" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(39.51 .387 8.972)"/></g><g filter="url(#k)"><ellipse cx="47.523" cy="-6.092" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 47.523 -6.092)"/></g><g filter="url(#l)"><ellipse cx="41.412" cy="6.333" fill="#47bfff" rx="5.971" ry="9.665" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 41.412 6.333)"/></g><g filter="url(#m)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#n)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#o)"><ellipse cx="35.651" cy="29.907" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 35.651 29.907)"/></g><g filter="url(#p)"><ellipse cx="38.418" cy="32.4" fill="#47bfff" rx="5.971" ry="15.297" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 38.418 32.4)"/></g></g><defs><filter id="b" width="60.045" height="41.654" x="-19.77" y="16.149" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-54.613" y="-7.533" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-49.64" y="2.03" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-45.045" y="20.029" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-43.513" y="21.178" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="15.756" y="-17.901" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-27.636" y="-22.853" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="20.116" y="-38.415" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="24.641" y="-11.323" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="8.244" y="-2.416" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="18.713" y="10.588" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter></defs></svg>
```

</details>

<details><summary><code>src/assets/main.css</code> — new</summary>

```css
@import 'tailwindcss';
```

</details>

<details><summary><code>src/App.vue</code> — new</summary>

```vue
<script setup lang="ts">
// Empty for now. Chapter 01 fills it with the first grades.
</script>

<template>
  <main class="mx-auto max-w-3xl p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
    <p class="mt-2 text-slate-500">The project runs. Tailwind works.</p>
  </main>
</template>
```

</details>

<details><summary><code>src/main.ts</code> — new</summary>

```ts
import './assets/main.css'

import { createApp } from 'vue'

import App from './App.vue'

createApp(App).mount('#app')
```

</details>

<details><summary><code>.gitignore</code> — new</summary>

```gitignore
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?
```

</details>

<details><summary><code>index.html</code> — new</summary>

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Galactic Gradebook</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

</details>

<details><summary><code>package.json</code> — new</summary>

```json
{
  "name": "my-gradebook",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview",
    "type-check": "vue-tsc --build"
  },
  "dependencies": {
    "vue": "^3.5.46"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.3.5",
    "@types/node": "^26.6.6",
    "@vitejs/plugin-vue": "^6.0.11",
    "@vue/tsconfig": "^0.9.1",
    "tailwindcss": "^4.3.5",
    "typescript": "~6.0.3",
    "vite": "^8.4.0",
    "vue-tsc": "^3.3.14"
  }
}
```

</details>

<details><summary><code>tsconfig.app.json</code> — new</summary>

```json
{
  "extends": "@vue/tsconfig/tsconfig.dom.json",
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "types": ["vite/client"],
    "allowArbitraryExtensions": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"]
}
```

</details>

<details><summary><code>tsconfig.json</code> — new</summary>

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

</details>

<details><summary><code>tsconfig.node.json</code> — new</summary>

```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023"],
    "types": ["node"],
    "skipLibCheck": true,

    /* Bundler mode */
    "module": "nodenext",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
```

</details>

<details><summary><code>vite.config.ts</code> — new</summary>

```ts
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    // Inside the container Vite has to listen on every interface. The default
    // 'localhost' binds to the loopback interface *of the container* only - the
    // dev server would be unreachable from your machine, port forwarding or not.
    host: '0.0.0.0',
    port: 5173,
    // Without strictPort Vite silently falls back to 5174 when 5173 is taken.
    // The dev container's port forwarding then points at nothing.
    strictPort: true,
    watch: {
      // No inotify events arrive through a bind mount from the host into the
      // container (Podman/Docker on macOS and Windows). Without polling Vite
      // NEVER notices a change: no hot reload, and even a hard reload keeps
      // serving the old version from its module graph.
      // Costs a little CPU - in return, save-and-see works.
      usePolling: true,
      interval: 300,
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
})
```

</details>

<!-- listing:end -->
