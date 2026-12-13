# Chapter 00 — Scaffolding the project

> **Time:** about 45–60 min
> **Concepts:** [Setup](../concepts/00-setup.md), [Project anatomy and npm](../concepts/16-project-anatomy.md)

## Where you stand

Before you start, three things should be in place on your machine. Podman is running (you can start
it with `podman machine start`), VS Code has the *Dev Containers* extension installed, and your user
settings contain `"dev.containers.dockerPath": "podman"`. You do **not** need to install Node on
your machine, because everything that needs it will run inside a container.

## What's new

By the end of this chapter you will have an empty Vue 3 project with Vite and TypeScript that runs
in a dev container. You will also add Tailwind, which is the first package you install yourself. We
deliberately stop there. The router, the store, the tests and the linters each arrive in the chapter
that first needs them, so that you always know why a tool is part of your project.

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

1. **Create the project folder next to this repository, not inside it.** Your rebuild deserves its
   own Git history, and you should be able to delete it and start over without touching the
   tutorial. The two folders should sit side by side:

   ```
   ~/projects/nodejs/
     galactic-gradebook/   ← this repository (tutorial + reference), read only
     my-gradebook/         ← your rebuild, its own repository
   ```

   Please name the folder `my-gradebook`. The folder name becomes the package name in
   `package.json`, and because the snapshots in this repository use the same name, a `diff` between
   your project and a snapshot will only show real differences.

2. **Copy the template.** The folder [`tutorial/templates/`](../../templates/) contains the few files
   your project needs before it can start. Copy all of them into your empty folder, and make sure
   that the folder whose name begins with a dot comes along:

   ```bash
   mkdir -p ~/projects/nodejs/my-gradebook
   cp -a ~/projects/nodejs/galactic-gradebook/tutorial/templates/. ~/projects/nodejs/my-gradebook/
   ```

   This gives you two things: `.devcontainer/`, which describes the container, and `vite.config.ts`,
   which already configures Vite to work inside it. The page on [Setup](../concepts/00-setup.md)
   explains why every line is there, and the minutes while the container builds are a good time to
   read it.

3. **Open the folder in VS Code, open the command palette and choose *Dev Containers: Reopen in
   Container*.** The first start takes a few minutes, and it is worth watching the log.

   Once the container is up, the script `.devcontainer/post-create.sh` runs and notices that there
   is no `package.json` yet. This solves a chicken-and-egg problem: you need Node to create a
   project, but you only have Node inside the container, and the container is normally built for a
   project that already exists. The script therefore creates the project from **inside** the
   container, using a command like this one:

   ```bash
   npx create-vite@9 my-gradebook --template vue-ts --no-interactive
   ```

   It creates the project in a temporary folder first and then copies the result into yours
   **without overwriting** anything, so the `vite.config.ts` from the template takes precedence over
   the plain one that the scaffold generates. Finally it runs `npm install`. You can run the script
   again at any time with `bash .devcontainer/post-create.sh`. If a `package.json` already exists,
   it only installs the dependencies.

4. **Start the development server.** Open a terminal in VS Code, which automatically runs inside the
   container, and enter:

   ```bash
   npm run dev
   ```

   Now open <http://localhost:5173> in the browser on your machine. You should see the starter page
   that Vite provides.

5. **Look around before you change anything.** Open `index.html`, then `src/main.ts`, then
   `src/App.vue`. This is the same order in which the browser loads them, so reading them this way
   shows you how the page comes to life. The page on
   [Project anatomy and npm](../concepts/16-project-anatomy.md) walks you through every file the
   scaffold created, including the three `tsconfig` files.

6. **Clean up.** The starter page is a demonstration, and we want to begin with a blank canvas so
   that every line in the project is one you understand. Remove the example files:

   ```bash
   rm -r src/components src/assets src/style.css public/icons.svg README.md
   ```

   We keep `public/favicon.svg`, because the browser tab still needs an icon.

7. **Add a `type-check` script.** The scaffold only checks your types as part of `build`. During the
   tutorial you will want to run that check on its own, without producing a build, so add one more
   line to the `scripts` section of `package.json`:

   <!-- example -->
   ```json
   "type-check": "vue-tsc --build"
   ```

8. **Add Tailwind, your first package.** Adding a library always follows the same three moves: you
   install it, you connect it to the project, and then you use it. Start with the installation:

   ```bash
   npm install -D tailwindcss @tailwindcss/vite
   ```

   The `-D` option records the package under `devDependencies`, because Tailwind does its work while
   the project is built and no Tailwind library is sent to the browser. Next, connect it in two
   places. In `vite.config.ts`, add `import tailwindcss from '@tailwindcss/vite'` and change the
   plugin list to `plugins: [vue(), tailwindcss()]`. Then create a new file `src/assets/main.css`
   that contains a single line, `@import 'tailwindcss';`.

   That is the whole setup of Tailwind 4. There is **no** `tailwind.config.js`; if a tutorial you
   find online creates one, it was written for version 3.

9. **Wire everything together.** Change `src/main.ts` so that it imports the new CSS file instead of
   the `style.css` you deleted, and reduce `src/App.vue` to a heading. You will find both files in
   the listing at the end of this chapter. In `index.html`, set the `<title>` to
   `Galactic Gradebook`, so the browser tab carries the name of your app.

10. **Create the repository.** From now on, every chapter ends with a commit, which gives you a
    working state to return to whenever an experiment goes wrong:

    ```bash
    git init
    git add -A && git commit -m "chore: Vue project with Vite, TypeScript and Tailwind"
    ```

    Have a look at `.gitignore` before this first commit. The scaffold already excludes
    `node_modules` and `dist`, which can both be recreated at any time. This matters because files
    that have entered the history are tedious to remove again.

### Polish

There is not much to polish yet, but the heading already gives you a first taste of Tailwind. The
`<h1>` in `App.vue` carries `text-3xl font-bold text-slate-800`, and `<main>` carries
`mx-auto max-w-3xl p-8`. These classes also serve as a test. If the heading appears large and dark
grey in the browser, Tailwind is working. If it is small and black, either the CSS import or the Vite
plugin is missing. To learn what the classes mean, read
[Styling and theming](../concepts/12-styling-tailwind.md#tailwind-basics).

## What's still simplified

Your project is intentionally bare. The table shows what is missing and where it arrives.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| There is no formatter and no linter. | There is hardly any code to check yet. | [Chapter 02](02-first-component.md) |
| The Vue DevTools are not installed. | The app has no reactive state to inspect yet. | [Chapter 01](01-first-grades.md) |
| There is no `@/` import alias. | All files still sit close to `App.vue`. | [Chapter 04](04-seed-and-types.md) |
| The router, Pinia and Vitest are missing. | Each of them arrives with its first real use. | [06](06-router-two-views.md), [08](08-auth-store.md), [19](19-tests-vitest.md) |

## Review

Before you continue, check that your project behaves as follows.

- [ ] `npm run dev` runs in the container, and <http://localhost:5173> shows "Galactic Gradebook".
- [ ] <http://127.0.0.1:5173> answers **as well**. If it does not, two port forwards are competing
      with each other (see [Setup](../concepts/00-setup.md)).
- [ ] The heading is large and grey, which tells you that Tailwind works.
- [ ] When you change the text in `App.vue` and save, the browser updates **without** a reload.
- [ ] Both `npm run type-check` and `npm run build` finish without errors.
- [ ] A file that you create inside the container belongs to your user on the host (check with
      `ls -l`).
- [ ] `lsof -nP -iTCP:5173 -sTCP:LISTEN` on your machine shows exactly **one** line.
- [ ] You can explain why the project is scaffolded inside the container, and why the script copies
      with `cp -n` rather than `cp`.
- [ ] You can say what breaks if `host: '0.0.0.0'` or `usePolling` is missing from `vite.config.ts`.
- [ ] You can trace the way from `/` to `index.html`, `main.ts` and `App.vue`, and say why there are
      three `tsconfig` files and which one checks `vite.config.ts`.

## Commit

You already made this chapter's commit in step 10, and it is the first one in your history.

## Further reading

- [Concepts: Setup](../concepts/00-setup.md) explains why we use a container, why `node_modules`
  lives in a volume, and why Vite needs `host: '0.0.0.0'` and polling.
- [Concepts: Project anatomy and npm](../concepts/16-project-anatomy.md) explains what each file of
  the scaffold does, how `dependencies` differ from `devDependencies`, what the lockfile is for and
  how version ranges work.
- [How-to: Use the dev container](../how-to/use-the-dev-container.md) covers rebuilding and resetting it.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/00-scaffold/`](../../steps/00-scaffold/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 00
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/00-scaffold
```

**13 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json .... ★ new
public/
  favicon.svg ........ ★ new
src/
  assets/
    main.css ......... ★ new
  App.vue ............ ★ new
  main.ts ............ ★ new
.gitignore ........... ★ new
index.html ........... ★ new
package-lock.json .... ★ new  (generated)
package.json ......... ★ new
tsconfig.app.json .... ★ new
tsconfig.json ........ ★ new
tsconfig.node.json ... ★ new
vite.config.ts ....... ★ new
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
