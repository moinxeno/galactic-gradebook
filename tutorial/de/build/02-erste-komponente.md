# Kapitel 02 — Die erste eigene Komponente

> **Zeit:** ca. 1–1,5 h
> **Konzepte:** [Komponenten](../konzepte/05-komponenten.md), [Projektanatomie und npm](../konzepte/16-projektanatomie.md)

## Wo du stehst

`App.vue` zeigt eine Notenliste mit Durchschnitt und Verteilung, dazu einen Button „Add a 3"
und einen `watch` aus den Übungen. Alles steckt in einer Datei.

## Was dazukommt

Zwei Komponenten mit Props: `GradeBadge` zeigt eine einzelne Note, `StatTile` eine Kennzahl.
Beide bleiben bis zum Ende im Projekt. Und sobald es mehr als eine Datei gibt, lohnen sich ein
Formatter und zwei Linter: Prettier, oxlint und ESLint.

```mermaid
flowchart TD
  App["App.vue"] --> Badge["+ components/GradeBadge.vue"]
  App --> Tile["+ components/StatTile.vue"]
  Tools["+ Prettier · oxlint · ESLint"]
  classDef new stroke-width:3px
  class Badge,Tile,Tools new
```

## Der Weg

1. **Die Übungen abräumen.** Entferne den Button „Add a 3" und den `watch` aus `App.vue` — sie
   haben in Kapitel 01 ihren Zweck erfüllt.

2. **`src/components/GradeBadge.vue`** — nimmt eine Note und zeigt sie an:

   ```vue
   <script setup lang="ts">
   defineProps<{
     grade: number | null
   }>()
   </script>

   <template>
     <span class="badge">{{ grade === null ? '–' : grade }}</span>
   </template>

   <style scoped>
   .badge {
     display: inline-flex;
     min-width: 2rem;
     justify-content: center;
     border-radius: 0.5rem;
     padding: 0.25rem 0.5rem;
     background: #e2e8f0;
     font-variant-numeric: tabular-nums;
   }
   </style>
   ```

   Hier steht bewusst `<style scoped>` statt Tailwind: Scoped CSS solltest du einmal gesehen
   haben. Vue hängt den Elementen der Komponente und den Selektoren ein eindeutiges Attribut an,
   damit `.badge` hier nie mit einem `.badge` anderswo kollidiert. Öffne in den DevTools den Tab
   *Elements* und such nach `data-v-…`.

3. **`src/components/StatTile.vue`** — `label`, `value` und ein optionaler `hint`:

   ```vue
   <script setup lang="ts">
   defineProps<{
     label: string
     value: string
     // Optional: the `?` makes the prop `string | undefined`.
     hint?: string
   }>()
   </script>
   ```

   Das Template steht im Listing — drei `<p>`-Elemente, der Hinweis mit `v-if="hint"`.

4. **Beide in `App.vue` benutzen.** Die `v-for`-Liste rendert jetzt
   `<GradeBadge :grade="grade" />`, und über der Liste stehen drei `<StatTile>`: Anzahl,
   Durchschnitt, häufigste Note. „Häufigste" ist ein weiteres `computed` über `distribution`.

   `value` ist ein `string` — also geht der Durchschnitt als `average.toFixed(1)` hinein und die
   Anzahl als `String(grades.length)`. Übergibst du eine Zahl, beschwert sich
   `npm run type-check`.

5. **Props gehen nur in eine Richtung.** Versuch absichtlich, in der Komponente `grade = 4` zu
   schreiben. Vue warnt in der Konsole. Sollen Daten zurückfließen, ist das ein Emit —
   [Kapitel 03](03-eingabe-roh.md) behandelt das.

6. **Prettier, oxlint und ESLint hinzufügen.** Eine Installation für alle:

   ```bash
   npm install -D prettier eslint eslint-plugin-vue @vue/eslint-config-typescript \
     eslint-config-prettier oxlint eslint-plugin-oxlint jiti npm-run-all2
   ```

   Wofür jedes da ist:

   | Paket | Aufgabe |
   | --- | --- |
   | `prettier` | Formatierung — Einrückung, Anführungszeichen, Zeilenumbrüche. Keine Bugs. |
   | `oxlint` | ein sehr schneller Linter für die häufigen Korrektheitsfehler |
   | `eslint` + `eslint-plugin-vue` | langsamer, versteht aber Vue-Templates |
   | `@vue/eslint-config-typescript` | ESLint-Regeln für TypeScript in `.vue`-Dateien |
   | `eslint-config-prettier` | schaltet jede ESLint-Regel ab, die Prettier schon erledigt |
   | `eslint-plugin-oxlint` | schaltet jede ESLint-Regel ab, die oxlint schon erledigt |
   | `jiti` | lässt ESLint eine Konfiguration in TypeScript lesen |
   | `npm-run-all2` | `run-s` — mehrere npm-Scripts nacheinander ausführen |

   Dann die Konfigurationsdateien, alle im Projektwurzelverzeichnis — sie stehen im Listing am
   Ende dieses Kapitels: `.prettierrc.json`, `.oxlintrc.json`, `eslint.config.ts`,
   `.editorconfig` und `.gitattributes`. `tsconfig.node.json` bekommt `eslint.config.ts` in sein
   `include`, damit auch die Konfiguration typgeprüft wird. `.gitignore` bekommt `.eslintcache`,
   und `.vscode/extensions.json` empfiehlt die passenden VS-Code-Extensions.

   Und vier Scripts in der `package.json`:

   ```json
   "lint": "run-s \"lint:*\"",
   "lint:oxlint": "oxlint . --fix",
   "lint:eslint": "eslint . --fix --cache",
   "format": "prettier --write --experimental-cli src/"
   ```

   `run-s "lint:*"` führt jedes Script aus, das mit `lint:` beginnt, oxlint zuerst.

7. **Laufen lassen.** `npm run format`, dann `npm run lint`. Der DevContainer formatiert schon
   beim Speichern (`editor.formatOnSave` in `devcontainer.json`) — mit `.prettierrc.json` nimmt
   er jetzt *deine* Einstellungen: keine Semikolons, einfache Anführungszeichen, 100 Spalten.

### Feinschliff

`StatTile` bekommt sein Aussehen von Tailwind:

- `rounded-lg border border-slate-200 bg-white p-4` — eine Karte: abgerundete Ecken, ein feiner
  Rahmen, weißer Hintergrund, Innenabstand
- `text-xs font-medium tracking-wide text-slate-500 uppercase` am Label — kleine, gesperrte
  Großbuchstaben in Grau sind der klassische Look für „Beschriftung über einer Zahl"
- `grid gap-4 sm:grid-cols-3` um die drei Kacheln in `App.vue` — auf dem Handy eine Spalte, ab
  dem Breakpoint `sm` drei. `sm:` ist eine Variante wie `hover:`, nur für die Bildschirmbreite.

## Was noch vereinfacht ist

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| `grade: number \| null` statt `Grade \| null` | den Typ `Grade` gibt es noch nicht | [Kapitel 04](04-seed-und-typen.md) |
| Keine Farbe pro Note | ohne Design-Tokens wäre das doppelte Arbeit | [Kapitel 17](17-tailwind-layout.md) |
| `<style scoped>` in `GradeBadge` | für eine Komponente in Ordnung, und jetzt hast du es gesehen | [Kapitel 17](17-tailwind-layout.md) |
| Rohe Palettenfarben wie `text-slate-500` | es gibt noch kein Designsystem | [Kapitel 17](17-tailwind-layout.md) |
| Kein `title`, kein `aria-label` | kommt mit den Bezeichnungen der Akademie | [Kapitel 15](15-vier-akademien.md) |

## Review

- [ ] Die Notenliste besteht aus `GradeBadge`-Komponenten
- [ ] Über der Liste stehen drei Kennzahlen als `StatTile`
- [ ] `<GradeBadge :grade="null" />` zeigt `–`
- [ ] Ein fehlendes Pflicht-Prop ist ein Fehler in `npm run type-check`, nicht nur im Browser
- [ ] `npm run lint` meldet nichts, und ein zweites `npm run format` ändert nichts mehr

## Commit

```bash
git add -A && git commit -m "refactor: GradeBadge und StatTile; Prettier, oxlint, ESLint"
```

## Zum Nachlesen

- [Konzepte: Komponenten](../konzepte/05-komponenten.md) — Props, Emits, Slots
- [Konzepte: Projektanatomie und npm](../konzepte/16-projektanatomie.md) — was `-D` bedeutet,
  und was gerade mit `package.json` und `package-lock.json` passiert ist

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`steps/02-first-component/`](../../../steps/02-first-component/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/02-first-component
```

**13 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json  ✎ geändert
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue  ★ neu
    StatTile.vue  ★ neu
  App.vue  ✎ geändert
  main.ts
.editorconfig  ★ neu
.gitattributes  ★ neu
.gitignore  ✎ geändert
.oxlintrc.json  ★ neu
.prettierrc.json  ★ neu
eslint.config.ts  ★ neu
index.html
package-lock.json  ✎ geändert  (generiert)
package.json  ✎ geändert
tsconfig.app.json
tsconfig.json
tsconfig.node.json  ✎ geändert
vite.config.ts
```

<details><summary><code>.vscode/extensions.json</code> — geändert</summary>

```json
{
  "recommendations": [
    "Vue.volar",
    "dbaeumer.vscode-eslint",
    "EditorConfig.EditorConfig",
    "oxc.oxc-vscode",
    "esbenp.prettier-vscode"
  ]
}
```

</details>

<details><summary><code>src/components/GradeBadge.vue</code> — neu</summary>

```vue
<script setup lang="ts">
defineProps<{
  grade: number | null
}>()
</script>

<template>
  <span class="badge">{{ grade === null ? '–' : grade }}</span>
</template>

<!--
  `scoped` limits these rules to this component: Vue adds a unique attribute
  to the elements and to the selectors. From chapter 17 on, Tailwind classes
  replace this block - but you should have seen scoped CSS once.
-->
<style scoped>
.badge {
  display: inline-flex;
  min-width: 2rem;
  justify-content: center;
  border-radius: 0.5rem;
  padding: 0.25rem 0.5rem;
  background: #e2e8f0;
  font-variant-numeric: tabular-nums;
}
</style>
```

</details>

<details><summary><code>src/components/StatTile.vue</code> — neu</summary>

```vue
<script setup lang="ts">
defineProps<{
  label: string
  value: string
  // Optional: the `?` makes the prop `string | undefined`.
  hint?: string
}>()
</script>

<template>
  <div class="rounded-lg border border-slate-200 bg-white p-4">
    <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">{{ label }}</p>
    <p class="mt-1 text-2xl font-semibold tabular-nums">{{ value }}</p>
    <p v-if="hint" class="mt-1 text-xs text-slate-500">{{ hint }}</p>
  </div>
</template>
```

</details>

<details><summary><code>src/App.vue</code> — geändert</summary>

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import GradeBadge from './components/GradeBadge.vue'
import StatTile from './components/StatTile.vue'

// Hardcoded. Where the numbers really come from is chapter 04.
const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])

const average = computed(() => {
  if (grades.value.length === 0) return null
  const sum = grades.value.reduce((a, b) => a + b, 0)
  return sum / grades.value.length
})

const distribution = computed(() => {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  for (const grade of grades.value) counts[grade] += 1
  return counts
})

/** The grade that occurs most often - the first one wins a tie. */
const mostCommon = computed(() => {
  let best: number | null = null
  for (const [grade, count] of Object.entries(distribution.value)) {
    if (count > 0 && (best === null || count > distribution.value[best])) best = Number(grade)
  }
  return best
})
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>

    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile label="Grades" :value="String(grades.length)" />
      <StatTile label="Average" :value="average === null ? '–' : average.toFixed(1)" />
      <StatTile
        label="Most common"
        :value="mostCommon === null ? '–' : String(mostCommon)"
        hint="the first one wins a tie"
      />
    </div>

    <ul class="flex flex-wrap gap-2">
      <li v-for="(grade, index) in grades" :key="index">
        <GradeBadge :grade="grade" />
      </li>
    </ul>

    <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
      {{ grade }}: {{ count }}×
    </p>
  </main>
</template>
```

</details>

<details><summary><code>.editorconfig</code> — neu</summary>

```ini
[*.{js,jsx,mjs,cjs,ts,tsx,mts,cts,vue,css,scss,sass,less,styl}]
charset = utf-8
indent_size = 2
indent_style = space
insert_final_newline = true
trim_trailing_whitespace = true
end_of_line = lf
max_line_length = 100
```

</details>

<details><summary><code>.gitattributes</code> — neu</summary>

```text
* text=auto eol=lf
```

</details>

<details><summary><code>.gitignore</code> — geändert</summary>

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

# ESLint
.eslintcache
```

</details>

<details><summary><code>.oxlintrc.json</code> — neu</summary>

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["eslint", "typescript", "unicorn", "oxc", "vue"],
  "env": {
    "browser": true
  },
  "categories": {
    "correctness": "error"
  }
}
```

</details>

<details><summary><code>.prettierrc.json</code> — neu</summary>

```json
{
  "$schema": "https://json.schemastore.org/prettierrc",
  "semi": false,
  "singleQuote": true,
  "printWidth": 100
}
```

</details>

<details><summary><code>eslint.config.ts</code> — neu</summary>

```ts
import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginOxlint from 'eslint-plugin-oxlint'
import skipFormatting from 'eslint-config-prettier/flat'

// Two linters, one job each:
//   oxlint - very fast, catches the common correctness bugs
//   ESLint - slower, but knows Vue templates (eslint-plugin-vue)
// eslint-plugin-oxlint switches off every ESLint rule that oxlint already
// covers, and eslint-config-prettier every rule Prettier takes care of.
export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  skipFormatting,
)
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
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview",
    "type-check": "vue-tsc --build",
    "lint": "run-s \"lint:*\"",
    "lint:oxlint": "oxlint . --fix",
    "lint:eslint": "eslint . --fix --cache",
    "format": "prettier --write --experimental-cli src/"
  },
  "dependencies": {
    "vue": "^3.5.46"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.3.5",
    "@types/node": "^26.6.6",
    "@vitejs/plugin-vue": "^6.0.11",
    "@vue/eslint-config-typescript": "^14.9.0",
    "@vue/tsconfig": "^0.9.1",
    "eslint": "^10.16.0",
    "eslint-config-prettier": "^10.1.9",
    "eslint-plugin-oxlint": "^1.97.0",
    "eslint-plugin-vue": "^10.13.0",
    "jiti": "^2.7.0",
    "npm-run-all2": "^9.1.0",
    "oxlint": "^1.97.0",
    "prettier": "^3.10.2",
    "tailwindcss": "^4.3.5",
    "typescript": "~6.0.3",
    "vite": "^8.4.0",
    "vite-plugin-vue-devtools": "^8.2.1",
    "vue-tsc": "^3.3.14"
  }
}
```

</details>

<details><summary><code>tsconfig.node.json</code> — geändert</summary>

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
  "include": ["vite.config.ts", "eslint.config.ts"]
}
```

</details>

<!-- listing:end -->
