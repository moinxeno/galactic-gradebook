# Kapitel 00 — Das Projekt anlegen

> **Zeit:** ca. 45–60 min
> **Konzepte:** [Setup](../konzepte/00-setup.md), [Projektanatomie und npm](../konzepte/16-projektanatomie.md)

## Wo du stehst

Podman läuft (`podman machine start`), VS Code hat die Extension *Dev Containers*, und in deinen
Benutzereinstellungen steht `"dev.containers.dockerPath": "podman"`. Node brauchst du auf deinem
Rechner **nicht**.

## Was dazukommt

Ein leeres Vue-3-Projekt mit Vite und TypeScript, das in einem DevContainer läuft — und Tailwind
als erstes Paket, das du selbst hinzufügst. Sonst nichts: Router, Store, Tests und Linter kommen
in dem Kapitel, das sie braucht.

```mermaid
flowchart TD
  html["+ index.html"] --> main["+ src/main.ts<br/>createApp(App)"]
  main --> App["+ src/App.vue"]
  main --> css["+ src/assets/main.css<br/>@import 'tailwindcss'"]
  vite["+ vite.config.ts<br/>vue() + tailwindcss()"] -.liefert aus.-> html
  classDef new stroke-width:3px
  class html,main,App,css,vite new
```

## Der Weg

1. **Den Projektordner anlegen — neben diesem Repository, nicht darin.**

   ```
   ~/projects/nodejs/
     galactic-gradebook/   ← dieses Repository (Tutorial + Referenz), nur lesen
     my-gradebook/         ← dein Nachbau, ein eigenes Repository
   ```

   Nenn ihn `my-gradebook`. Der Name wird zum Paketnamen in der `package.json`, und mit
   demselben Namen wie in den Snapshots bleibt dein `diff` gegen sie sauber.

2. **Die Vorlage kopieren.** Alles aus [`tutorial/vorlagen/`](../../vorlagen/) kommt in deinen
   leeren Ordner — achte auf den Punkt-Ordner:

   ```bash
   mkdir -p ~/projects/nodejs/my-gradebook
   cp -a ~/projects/nodejs/galactic-gradebook/tutorial/vorlagen/. ~/projects/nodejs/my-gradebook/
   ```

   Das sind zwei Dinge: `.devcontainer/` (der Container) und `vite.config.ts` (Vite, schon für
   den Container eingerichtet). *Warum* jede Zeile da steht, erklärt die Seite
   [Setup](../konzepte/00-setup.md) — lies sie, während der Container baut.

3. **Den Ordner in VS Code öffnen → Befehlspalette → *Dev Containers: Reopen in Container*.**

   Der erste Start dauert ein paar Minuten. Schau ins Log: Sobald der Container läuft, startet
   `.devcontainer/post-create.sh` und merkt, dass es noch keine `package.json` gibt. Das ist das
   Henne-Ei-Problem — ohne Node kein Projekt, und außerhalb des Containers hast du kein Node.
   Also legt das Skript das Projekt **im** Container an:

   ```bash
   npx create-vite@9 my-gradebook --template vue-ts --no-interactive
   ```

   Das passiert in `/tmp`, danach wird das Ergebnis herüberkopiert, **ohne etwas zu
   überschreiben** — deine `vite.config.ts` aus der Vorlage gewinnt gegen die schlichte aus dem
   Gerüst. Dann `npm install`. Erneut starten kannst du das jederzeit mit
   `bash .devcontainer/post-create.sh`; liegt schon eine `package.json` da, wird nur installiert.

4. **Starten.** Terminal in VS Code (das ist im Container):

   ```bash
   npm run dev
   ```

   Öffne <http://localhost:5173> auf deinem Rechner. Du siehst die Startseite von Vite.

5. **Erst umschauen, dann ändern.** Öffne `index.html`, `src/main.ts` und `src/App.vue`, in
   dieser Reihenfolge — das ist der Weg, den der Browser nimmt.
   [Projektanatomie und npm](../konzepte/16-projektanatomie.md) geht jede Datei durch, die das
   Gerüst angelegt hat, auch die drei `tsconfig`-Dateien.

6. **Aufräumen.** Du willst eine leere Fläche:

   ```bash
   rm -r src/components src/assets src/style.css public/icons.svg README.md
   ```

   `public/favicon.svg` bleibt — der Browser-Tab braucht ein Icon.

7. **Ein `type-check`-Script ergänzen.** Das Gerüst prüft Typen nur als Teil von `build`. Du
   willst diese Prüfung auch einzeln laufen lassen, also bekommt die `package.json` unter
   `scripts` eine Zeile mehr:

   ```json
   "type-check": "vue-tsc --build"
   ```

8. **Tailwind hinzufügen — dein erstes Paket.** Das ist das Muster, das du ab jetzt für jede
   Bibliothek wiederholst: installieren, einhängen, benutzen.

   ```bash
   npm install -D tailwindcss @tailwindcss/vite
   ```

   `-D` legt es unter `devDependencies` ab: Tailwind läuft beim Bauen, nichts davon wird als
   Bibliothek an den Browser ausgeliefert. Dann zwei Stellen:

   - `vite.config.ts`: `import tailwindcss from '@tailwindcss/vite'` und
     `plugins: [vue(), tailwindcss()]`
   - eine neue `src/assets/main.css` mit einer einzigen Zeile, `@import 'tailwindcss';`

   Das ist das ganze Setup von Tailwind 4. Eine `tailwind.config.js` gibt es **nicht** — legt
   ein Tutorial im Netz eine an, ist es für Version 3.

9. **Verdrahten.** `src/main.ts` importiert die CSS-Datei statt der gelöschten `style.css`, und
   `src/App.vue` wird zu einer Überschrift. Beides steht im Listing am Ende dieses Kapitels. In
   `index.html` wird der `<title>` zu `Galactic Gradebook`.

10. **Das Repository anlegen.** Ab jetzt endet jedes Kapitel mit einem Commit:

    ```bash
    git init
    git add -A && git commit -m "chore: Vue-Projekt mit Vite, TypeScript und Tailwind"
    ```

    Wirf vor dem ersten Commit einen Blick in die `.gitignore` — das Gerüst schließt
    `node_modules` und `dist` schon aus. Was einmal in der Historie landet, wird man nur mühsam
    wieder los.

### Feinschliff

Zu polieren gibt es noch nichts, aber die Überschrift in `App.vue` trägt schon fünf
Tailwind-Klassen: `text-3xl font-bold text-slate-800` am `<h1>`, `mx-auto max-w-3xl p-8` an
`<main>`. Ist die Überschrift im Browser groß und dunkelgrau, funktioniert Tailwind. Ist sie
klein und schwarz, fehlt der CSS-Import oder das Vite-Plugin. Was die Klassen bedeuten:
[Styling mit Tailwind](../konzepte/12-styling-tailwind.md#tailwind-grundlagen).

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Kein Formatter, kein Linter | es gibt kaum Code zu prüfen | [Kapitel 02](02-erste-komponente.md) |
| Keine Vue DevTools | noch nichts Reaktives zum Anschauen | [Kapitel 01](01-erste-noten.md) |
| Kein Import-Alias `@/` | alles liegt neben `App.vue` | [Kapitel 04](04-seed-und-typen.md) |
| Router, Pinia, Vitest fehlen | jedes kommt mit seinem ersten echten Einsatz | [06](06-router-zwei-views.md), [08](08-auth-store.md), [19](19-tests-vitest.md) |

## Review

- [ ] `npm run dev` läuft im Container, <http://localhost:5173> zeigt „Galactic Gradebook"
- [ ] <http://127.0.0.1:5173> antwortet **auch** — sonst hast du zwei Port-Forwards (siehe
  [Setup](../konzepte/00-setup.md))
- [ ] Die Überschrift ist groß und grau: Tailwind funktioniert
- [ ] Du änderst den Text in `App.vue`, speicherst, und der Browser aktualisiert sich **ohne**
  Reload
- [ ] `npm run type-check` und `npm run build` laufen durch
- [ ] Eine im Container angelegte Datei gehört auf dem Host dir (`ls -l`)

## Commit

Schon in Schritt 10 erledigt — der Commit dieses Kapitels ist der erste.

## Zum Nachlesen

- [Konzepte: Setup](../konzepte/00-setup.md) — warum ein Container, warum ein Volume für
  `node_modules`, warum `host: '0.0.0.0'` und Polling
- [Konzepte: Projektanatomie und npm](../konzepte/16-projektanatomie.md) — was jede Datei des
  Gerüsts tut, `dependencies` vs. `devDependencies`, die Lockfile, Semver-Bereiche

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/00-scaffold/`](../../../steps/00-scaffold/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/00-scaffold
```

**13 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json  ★ neu
public/
  favicon.svg  ★ neu
src/
  assets/
    main.css  ★ neu
  App.vue  ★ neu
  main.ts  ★ neu
.gitignore  ★ neu
index.html  ★ neu
package-lock.json  ★ neu  (generiert)
package.json  ★ neu
tsconfig.app.json  ★ neu
tsconfig.json  ★ neu
tsconfig.node.json  ★ neu
vite.config.ts  ★ neu
```

<details><summary><code>.vscode/extensions.json</code> — neu</summary>

```json
{
  "recommendations": ["Vue.volar"]
}
```

</details>

<details><summary><code>public/favicon.svg</code> — neu</summary>

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="46" fill="none" viewBox="0 0 48 46"><path fill="#863bff" d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" style="fill:#863bff;fill:color(display-p3 .5252 .23 1);fill-opacity:1"/><mask id="a" width="48" height="46" x="0" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M25.842 44.938c-.664.844-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.183c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.498 0-3.579-1.842-3.579H1.133c-.92 0-1.456-1.04-.92-1.787L9.91.473c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.578 1.842 3.578h11.377c.943 0 1.473 1.088.89 1.832L25.843 44.94z" style="fill:#000;fill-opacity:1"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#ede6ff" rx="5.508" ry="14.704" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -4.47 31.516)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#ede6ff" rx="10.399" ry="29.851" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -39.328 7.883)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#7e14ff" rx="5.508" ry="30.487" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -25.913 -14.639)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -32.644 -3.334)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -34.34 30.47)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#ede6ff" rx="14.072" ry="22.078" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="rotate(93.35 24.506 48.493)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx=".387" cy="8.972" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(39.51 .387 8.972)"/></g><g filter="url(#k)"><ellipse cx="47.523" cy="-6.092" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 47.523 -6.092)"/></g><g filter="url(#l)"><ellipse cx="41.412" cy="6.333" fill="#47bfff" rx="5.971" ry="9.665" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 41.412 6.333)"/></g><g filter="url(#m)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#n)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#o)"><ellipse cx="35.651" cy="29.907" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 35.651 29.907)"/></g><g filter="url(#p)"><ellipse cx="38.418" cy="32.4" fill="#47bfff" rx="5.971" ry="15.297" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 38.418 32.4)"/></g></g><defs><filter id="b" width="60.045" height="41.654" x="-19.77" y="16.149" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-54.613" y="-7.533" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-49.64" y="2.03" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-45.045" y="20.029" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-43.513" y="21.178" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="15.756" y="-17.901" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-27.636" y="-22.853" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="20.116" y="-38.415" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="24.641" y="-11.323" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="8.244" y="-2.416" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="18.713" y="10.588" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter></defs></svg>
```

</details>

<details><summary><code>src/assets/main.css</code> — neu</summary>

```css
@import 'tailwindcss';
```

</details>

<details><summary><code>src/App.vue</code> — neu</summary>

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

<details><summary><code>src/main.ts</code> — neu</summary>

```ts
import './assets/main.css'

import { createApp } from 'vue'

import App from './App.vue'

createApp(App).mount('#app')
```

</details>

<details><summary><code>.gitignore</code> — neu</summary>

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

<details><summary><code>index.html</code> — neu</summary>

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

<details><summary><code>package.json</code> — neu</summary>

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

<details><summary><code>tsconfig.app.json</code> — neu</summary>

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

<details><summary><code>tsconfig.json</code> — neu</summary>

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

<details><summary><code>tsconfig.node.json</code> — neu</summary>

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

<details><summary><code>vite.config.ts</code> — neu</summary>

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
