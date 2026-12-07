# Chapter 02 — The first custom component

> **Time:** about 1–1.5 h
> **Concepts:** [Components](../concepts/05-components.md), [Project anatomy and npm](../concepts/16-project-anatomy.md)

## Where you stand

`App.vue` shows a grade list with average and distribution, plus an "Add a 3" button and a
`watch` from the exercises. Everything lives in one file.

## What's new

Two components with props: `GradeBadge` shows a single grade, `StatTile` shows a metric. Both
stay in the project until the end. And with more than one file, a formatter and two linters
start paying off: Prettier, oxlint and ESLint.

```mermaid
flowchart TD
  App["App.vue"] --> Badge["+ components/GradeBadge.vue"]
  App --> Tile["+ components/StatTile.vue"]
  Tools["+ Prettier · oxlint · ESLint"]
  classDef new stroke-width:3px
  class Badge,Tile,Tools new
```

## The path

1. **Clear out the exercises.** Remove the "Add a 3" button and the `watch` from `App.vue` —
   they did their job in chapter 01.

2. **`src/components/GradeBadge.vue`** — takes a grade and renders it:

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

   This one uses `<style scoped>` instead of Tailwind on purpose: you should have seen scoped
   CSS once. Vue adds a unique attribute to the component's elements and to the selectors, so
   `.badge` here can never collide with a `.badge` elsewhere. Open the DevTools *Elements* tab
   and look for `data-v-…`.

3. **`src/components/StatTile.vue`** — `label`, `value`, and an optional `hint`:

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

   The template is in the listing — three `<p>` elements, the hint with `v-if="hint"`.

4. **Use both in `App.vue`.** The `v-for` list now renders `<GradeBadge :grade="grade" />`, and
   three `<StatTile>`s sit above the list: count, average, most common grade. "Most common" is
   one more `computed` over `distribution`.

   `value` is a `string` — so the average goes in as `average.toFixed(1)` and the count as
   `String(grades.length)`. Pass a number and `npm run type-check` complains.

5. **Props are one-way.** Try, deliberately, to write `grade = 4` inside the component. Vue
   warns in the console. If data needs to flow back out, that's an emit —
   [chapter 03](03-raw-input.md) covers it.

6. **Add Prettier, oxlint and ESLint.** One install for all of them:

   ```bash
   npm install -D prettier eslint eslint-plugin-vue @vue/eslint-config-typescript \
     eslint-config-prettier oxlint eslint-plugin-oxlint jiti npm-run-all2
   ```

   What each one is for:

   | Package | Job |
   | --- | --- |
   | `prettier` | formatting — indentation, quotes, line breaks. Not bugs. |
   | `oxlint` | a very fast linter for the common correctness bugs |
   | `eslint` + `eslint-plugin-vue` | slower, but understands Vue templates |
   | `@vue/eslint-config-typescript` | ESLint rules for TypeScript in `.vue` files |
   | `eslint-config-prettier` | turns off every ESLint rule Prettier already handles |
   | `eslint-plugin-oxlint` | turns off every ESLint rule oxlint already handles |
   | `jiti` | lets ESLint read a config file written in TypeScript |
   | `npm-run-all2` | `run-s` — run several npm scripts one after another |

   Then the config files, all in the project root — they're in the listing at the end of this
   chapter: `.prettierrc.json`, `.oxlintrc.json`, `eslint.config.ts`, `.editorconfig` and
   `.gitattributes`. `tsconfig.node.json` gets `eslint.config.ts` in its `include`, so the
   config is type-checked too. `.gitignore` gets `.eslintcache`, and `.vscode/extensions.json`
   recommends the matching VS Code extensions.

   And four scripts in `package.json`:

   ```json
   "lint": "run-s \"lint:*\"",
   "lint:oxlint": "oxlint . --fix",
   "lint:eslint": "eslint . --fix --cache",
   "format": "prettier --write --experimental-cli src/"
   ```

   `run-s "lint:*"` runs every script starting with `lint:`, oxlint first.

7. **Run them.** `npm run format`, then `npm run lint`. The dev container already formats on
   save (`editor.formatOnSave` in `devcontainer.json`) — with `.prettierrc.json` in place, it
   now uses *your* settings: no semicolons, single quotes, 100 columns.

### Polish

`StatTile` gets its look from Tailwind:

- `rounded-lg border border-slate-200 bg-white p-4` — a card: rounded corners, a hairline
  border, white background, padding
- `text-xs font-medium tracking-wide text-slate-500 uppercase` on the label — small, spaced
  capitals in grey are the classic "label above a number" look
- `grid gap-4 sm:grid-cols-3` around the three tiles in `App.vue` — one column on a phone,
  three from the `sm` breakpoint up. `sm:` is a variant like `hover:`, only for screen width.

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| `grade: number \| null` instead of `Grade \| null` | the `Grade` type doesn't exist yet | [Chapter 04](04-seed-and-types.md) |
| No color per grade | without design tokens it'd be double work | [Chapter 17](17-tailwind-layout.md) |
| `<style scoped>` in `GradeBadge` | fine for one component, and you've seen it now | [Chapter 17](17-tailwind-layout.md) |
| Raw palette colors like `text-slate-500` | there's no design system yet | [Chapter 17](17-tailwind-layout.md) |
| No `title`, no `aria-label` | comes with the labels from the academy | [Chapter 15](15-four-academies.md) |

## Review

- [ ] The grade list is made of `GradeBadge` components
- [ ] Three metrics sit above the list as `StatTile`
- [ ] `<GradeBadge :grade="null" />` shows `–`
- [ ] A missing required prop is an error in `npm run type-check`, not just in the browser
- [ ] `npm run lint` reports nothing, and running `npm run format` twice changes nothing the
  second time

## Commit

```bash
git add -A && git commit -m "refactor: GradeBadge and StatTile; Prettier, oxlint, ESLint"
```

## Further reading

- [Concepts: Components](../concepts/05-components.md) — props, emits, slots
- [Concepts: Project anatomy and npm](../concepts/16-project-anatomy.md) — what `-D` means,
  and what just happened to `package.json` and `package-lock.json`

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/02-first-component/`](../../../steps/02-first-component/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/02-first-component
```

**13 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json  ✎ changed
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue  ★ new
    StatTile.vue  ★ new
  App.vue  ✎ changed
  main.ts
.editorconfig  ★ new
.gitattributes  ★ new
.gitignore  ✎ changed
.oxlintrc.json  ★ new
.prettierrc.json  ★ new
eslint.config.ts  ★ new
index.html
package-lock.json  ✎ changed  (generated)
package.json  ✎ changed
tsconfig.app.json
tsconfig.json
tsconfig.node.json  ✎ changed
vite.config.ts
```

<details><summary><code>.vscode/extensions.json</code> — changed</summary>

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

<details><summary><code>src/components/GradeBadge.vue</code> — new</summary>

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

<details><summary><code>src/components/StatTile.vue</code> — new</summary>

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

<details><summary><code>src/App.vue</code> — changed</summary>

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

<details><summary><code>.editorconfig</code> — new</summary>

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

<details><summary><code>.gitattributes</code> — new</summary>

```text
* text=auto eol=lf
```

</details>

<details><summary><code>.gitignore</code> — changed</summary>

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

<details><summary><code>.oxlintrc.json</code> — new</summary>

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

<details><summary><code>.prettierrc.json</code> — new</summary>

```json
{
  "$schema": "https://json.schemastore.org/prettierrc",
  "semi": false,
  "singleQuote": true,
  "printWidth": 100
}
```

</details>

<details><summary><code>eslint.config.ts</code> — new</summary>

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

<details><summary><code>package.json</code> — changed</summary>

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

<details><summary><code>tsconfig.node.json</code> — changed</summary>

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
