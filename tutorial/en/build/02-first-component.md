# Chapter 02 — The first custom component

> **Time:** about 1–1.5 h
> **Concepts:** [Components](../concepts/05-components.md), [Project anatomy and npm](../concepts/16-project-anatomy.md)

## Where you stand

`App.vue` shows a list of grades with their average and distribution, and it still contains the
*Add a 3* button and the `watch` from the exercises. All of this lives in a single file.

## What's new

You split the page into components. `GradeBadge` shows a single grade and `StatTile` shows one key
figure with a label. Both of them stay in the project until the very end. Because the project now
consists of several files, this is also a good moment to add a formatter and two linters (Prettier,
oxlint and ESLint), which keep the code consistent and point out mistakes early.

```mermaid
flowchart TD
  App["App.vue"] --> Badge["+ components/GradeBadge.vue"]
  App --> Tile["+ components/StatTile.vue"]
  Tools["+ Prettier · oxlint · ESLint"]
  classDef new stroke-width:3px
  class Badge,Tile,Tools new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 02` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 02 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Clear out the exercises.** Remove the *Add a 3* button and the `watch` from `App.vue`. They
   were there to show you how reactivity behaves, and they have done their job.

2. **Create `src/components/GradeBadge.vue`.** A component is a piece of the page with its own
   template, script and styles. This one receives a grade from its parent and displays it:

   **★ `src/components/GradeBadge.vue`** — new file
   <!-- from: tutorial/steps/02-first-component/src/components/GradeBadge.vue -->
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

   `defineProps` declares what the component expects to be given. Here that is a single value called
   `grade`, which is either a number or `null`.

   This component uses `<style scoped>` instead of Tailwind classes on purpose, so that you have seen
   scoped CSS at least once. Vue adds a unique attribute to the component's elements and to its CSS
   selectors, which means that `.badge` here can never collide with a `.badge` somewhere else. You
   can see this for yourself in the *Elements* tab of the browser DevTools by looking for an
   attribute that starts with `data-v-`.

3. **Create `src/components/StatTile.vue`.** The second component takes a `label`, a `value` and an
   optional `hint`:

   **★ `src/components/StatTile.vue`** — new file
   <!-- from: tutorial/steps/02-first-component/src/components/StatTile.vue -->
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

   The question mark marks `hint` as optional, so a tile can be used with or without it. Below the script, write the template. It consists of three `<p>` elements inside a card, and the one for the hint only appears when a hint was given, thanks to `v-if="hint"`:

   **★ `src/components/StatTile.vue`**
   <!-- from: tutorial/steps/02-first-component/src/components/StatTile.vue -->
   ```vue
   <template>
     <div class="rounded-lg border border-slate-200 bg-white p-4">
       <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">{{ label }}</p>
       <p class="mt-1 text-2xl font-semibold tabular-nums">{{ value }}</p>
       <p v-if="hint" class="mt-1 text-xs text-slate-500">{{ hint }}</p>
     </div>
   </template>
   ```

4. **Use both components in `App.vue`.** The list now renders `<GradeBadge :grade="grade" />` for each entry, and three `<StatTile>` components above the list show the number of grades, the average and the most common grade. Start in the script of `src/App.vue`: import the two components, and remove the `watch` and `addThree` together with their imports (step 1). The imports end up like this:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/02-first-component/src/App.vue -->
   ```ts
   <script setup lang="ts">
   import { computed, ref } from 'vue'
   import GradeBadge from './components/GradeBadge.vue'
   import StatTile from './components/StatTile.vue'

   // Hardcoded. Where the numbers really come from is chapter 04.
   const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
   ```

   The last figure needs one more `computed`, based on `distribution`. In `src/App.vue`, add it below `distribution`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/02-first-component/src/App.vue -->
   ```vue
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
   ```

   In the template of `src/App.vue`, remove the *Add a 3* button, put the tiles above the list, and let the list render the badges. The distribution at the bottom stays, in its new place:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/02-first-component/src/App.vue -->
   ```vue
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
   ```

   Note that `value` is declared as a `string`. For this reason you pass the average as
   `average.toFixed(1)` and the count as `String(grades.length)`. If you pass a number instead,
   `npm run type-check` reports an error, which is exactly the kind of mistake that types are meant
   to catch.

5. **Props only flow in one direction.** A parent passes data down, and the child may read it but
   not change it. To see this, try adding `@click="grade = 4"` to the badge's template. Vue refuses
   the assignment and warns you in the browser console. When a child needs to tell its parent
   something, it sends an *emit* instead, which [chapter 03](03-raw-input.md) introduces.

6. **Add Prettier, oxlint and ESLint.** A formatter takes care of how the code looks, and a linter
   looks for likely mistakes. You can install everything with a single command:

   ```bash
   npm install -D prettier eslint eslint-plugin-vue @vue/eslint-config-typescript \
     eslint-config-prettier oxlint eslint-plugin-oxlint jiti npm-run-all2
   ```

   Each of these packages has a specific job:

   | Package | Job |
   | --- | --- |
   | `prettier` | Formats the code (indentation, quotes, line breaks). It does not look for bugs. |
   | `oxlint` | A very fast linter that finds common correctness bugs. |
   | `eslint` and `eslint-plugin-vue` | A slower linter that also understands Vue templates. |
   | `@vue/eslint-config-typescript` | Provides ESLint rules for TypeScript inside `.vue` files. |
   | `eslint-config-prettier` | Turns off the ESLint rules that Prettier already takes care of. |
   | `eslint-plugin-oxlint` | Turns off the ESLint rules that oxlint already takes care of. |
   | `jiti` | Allows ESLint to read a configuration file written in TypeScript. |
   | `npm-run-all2` | Provides `run-s`, which runs several npm scripts one after another. |

   Next, create the configuration files in the project root. Prettier first, in `.prettierrc.json`. These settings mean no semicolons, single quotes and lines of up to 100 characters:

   **★ `.prettierrc.json`** — new file
   <!-- from: tutorial/steps/02-first-component/.prettierrc.json -->
   ```json
   {
     "$schema": "https://json.schemastore.org/prettierrc",
     "semi": false,
     "singleQuote": true,
     "printWidth": 100
   }
   ```

   Then oxlint, in `.oxlintrc.json`:

   **★ `.oxlintrc.json`** — new file
   <!-- from: tutorial/steps/02-first-component/.oxlintrc.json -->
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

   And ESLint in `eslint.config.ts`, which is configured in TypeScript (that is what `jiti` is for):

   **★ `eslint.config.ts`** — new file
   <!-- from: tutorial/steps/02-first-component/eslint.config.ts -->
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

   `.editorconfig` and `.gitattributes` tell editors and Git how to indent and which line endings to use:

   **★ `.editorconfig`** — new file
   <!-- from: tutorial/steps/02-first-component/.editorconfig -->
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

   **★ `.gitattributes`** — new file
   <!-- from: tutorial/steps/02-first-component/.gitattributes -->
   ```text
   * text=auto eol=lf
   ```

   Three existing files change as well. `tsconfig.node.json` adds `eslint.config.ts` to its `include` list, so that the configuration is type-checked too:

   **✎ `tsconfig.node.json`** — changed
   <!-- from: tutorial/steps/02-first-component/tsconfig.node.json -->
   ```json
       "noUnusedParameters": true,
       "erasableSyntaxOnly": true,
       "noFallthroughCasesInSwitch": true
     },
     "include": ["vite.config.ts", "eslint.config.ts"]
   }
   ```

   `.gitignore` gets `.eslintcache`, because a cache does not belong in the history:

   **✎ `.gitignore`** — changed
   <!-- from: tutorial/steps/02-first-component/.gitignore -->
   ```gitignore
   *.sln
   *.sw?

   # ESLint
   .eslintcache
   ```

   And `.vscode/extensions.json` recommends the matching editor extensions:

   **✎ `.vscode/extensions.json`** — changed
   <!-- from: tutorial/steps/02-first-component/.vscode/extensions.json -->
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

   Finally, add four scripts to `package.json`:

   **✎ `package.json`** — changed
   <!-- from: tutorial/steps/02-first-component/package.json -->
   ```json
   "lint": "run-s \"lint:*\"",
   "lint:oxlint": "oxlint . --fix",
   "lint:eslint": "eslint . --fix --cache",
   "format": "prettier --write --experimental-cli src/"
   ```

   The `lint` script uses `run-s "lint:*"`, which runs every script whose name starts with `lint:`,
   oxlint first. This way the fast checks report problems before the slower ones start.

7. **Run the tools.** Execute `npm run format` and then `npm run lint`. The dev container is already
   configured to format a file when you save it (`editor.formatOnSave` in `devcontainer.json`). With
   `.prettierrc.json` in place, it now follows *your* settings: no semicolons, single quotes and
   lines of up to 100 characters.

   **Try it:** indent one line of `App.vue` badly and save: the formatter straightens it. Then declare a
   variable you never use and run `npm run lint`: read what the linters report, and remove the
   variable again.

### Polish

`StatTile` gets its appearance from Tailwind classes. The combination
`rounded-lg border border-slate-200 bg-white p-4` turns it into a card with rounded corners, a thin
border, a white background and some space inside. The label uses
`text-xs font-medium tracking-wide text-slate-500 uppercase`, because small, widely spaced capital
letters in grey are a familiar way to mark a caption above a number. In `App.vue`, the three tiles
are wrapped in `grid gap-4 sm:grid-cols-3`, which shows them in one column on a phone and in three
columns on wider screens. The `sm:` prefix is a variant like `hover:`, except that it depends on the
width of the screen.

## What's still simplified

The components work, but they are not finished. Later chapters take care of the following points.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| The grade is typed as `number \| null` instead of `Grade \| null`. | The `Grade` type does not exist yet. | [Chapter 04](04-seed-and-types.md) |
| The grades do not have their own colours. | Without design tokens we would have to do the work twice. | [Chapter 17](17-tailwind-layout.md) |
| `GradeBadge` uses `<style scoped>`. | This is fine for one component, and you have now seen how it works. | [Chapter 17](17-tailwind-layout.md) |
| Raw palette colours such as `text-slate-500` appear in the markup. | There is no design system yet. | [Chapter 17](17-tailwind-layout.md) |
| The badge has no `title` or `aria-label`. | The grade names it would show arrive with the academies. | [Chapter 15](15-four-academies.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] The list of grades consists of `GradeBadge` components.
- [ ] Three key figures appear above the list as `StatTile` components.
- [ ] `<GradeBadge :grade="null" />` shows `–`.
- [ ] A missing required prop is reported by `npm run type-check`, and not only by the browser.
- [ ] `npm run lint` reports nothing, and running `npm run format` a second time changes nothing.
- [ ] You can say what `^` and `~` accept for a given version, and when to use `npm ci` instead of
      `npm install`.

## Commit

Your page looks the same as before but is now built from components, which is a good state to save.

```bash
git add -A && git commit -m "refactor: GradeBadge and StatTile; Prettier, oxlint, ESLint"
```

## Further reading

- [Concepts: Components](../concepts/05-components.md) explains props, emits and slots.
- [Concepts: Project anatomy and npm](../concepts/16-project-anatomy.md) explains what `-D` means
  and what just happened to `package.json` and `package-lock.json`.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/02-first-component/`](../../steps/02-first-component/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 02
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/02-first-component
```

**13 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json .... ✎ changed
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue ...     ★ new
    StatTile.vue .....     ★ new
  App.vue ............ ✎ changed
  main.ts
.editorconfig ........     ★ new
.gitattributes .......     ★ new
.gitignore ........... ✎ changed
.oxlintrc.json .......     ★ new
.prettierrc.json .....     ★ new
eslint.config.ts .....     ★ new
index.html
package-lock.json .... ✎ changed  (generated)
package.json ......... ✎ changed
tsconfig.app.json
tsconfig.json
tsconfig.node.json ... ✎ changed
vite.config.ts
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details open><summary><code>.vscode/extensions.json</code> — changed</summary>

```diff
 {
-  "recommendations": ["Vue.volar"]
+  "recommendations": [
+    "Vue.volar",
+    "dbaeumer.vscode-eslint",
+    "EditorConfig.EditorConfig",
+    "oxc.oxc-vscode",
+    "esbenp.prettier-vscode"
+  ]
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

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-import { computed, ref, watch } from 'vue'
+import { computed, ref } from 'vue'
+import GradeBadge from './components/GradeBadge.vue'
+import StatTile from './components/StatTile.vue'
 
 // Hardcoded. Where the numbers really come from is chapter 04.
 const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
 
-// Derived values are computed, never stored: they follow `grades` on their own.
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
 
-function addThree() {
-  grades.value.push(3)
-}
-
-// Not needed by the app - it is here so you see once when a watcher fires.
-watch(
-  () => grades.value.length,
-  (count, previous) => {
-    console.log(`grades: ${previous} -> ${count}`)
-  },
-)
+/** The grade that occurs most often - the first one wins a tie. */
+const mostCommon = computed(() => {
+  let best: number | null = null
+  for (const [grade, count] of Object.entries(distribution.value)) {
+    if (count > 0 && (best === null || count > distribution.value[best])) best = Number(grade)
+  }
+  return best
+})
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
     <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
 
-    <p class="text-lg">
-      Average:
-      <strong class="tabular-nums">{{ average === null ? '–' : average.toFixed(1) }}</strong>
-      <span class="text-slate-500">({{ grades.length }} grades)</span>
-    </p>
+    <div class="grid gap-4 sm:grid-cols-3">
+      <StatTile label="Grades" :value="String(grades.length)" />
+      <StatTile label="Average" :value="average === null ? '–' : average.toFixed(1)" />
+      <StatTile
+        label="Most common"
+        :value="mostCommon === null ? '–' : String(mostCommon)"
+        hint="the first one wins a tie"
+      />
+    </div>
 
     <ul class="flex flex-wrap gap-2">
-      <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
+      <li v-for="(grade, index) in grades" :key="index">
+        <GradeBadge :grade="grade" />
+      </li>
     </ul>
 
     <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
       {{ grade }}: {{ count }}×
     </p>
-
-    <button
-      type="button"
-      class="rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
-      @click="addThree"
-    >
-      Add a 3
-    </button>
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

<details open><summary><code>.gitignore</code> — changed</summary>

```diff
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
+
+# ESLint
+.eslintcache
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

<details open><summary><code>package.json</code> — changed</summary>

```diff
 {
   "name": "my-gradebook",
   "private": true,
   "version": "0.0.0",
   "type": "module",
   "scripts": {
     "dev": "vite",
     "build": "vue-tsc -b && vite build",
     "preview": "vite preview",
-    "type-check": "vue-tsc --build"
+    "type-check": "vue-tsc --build",
+    "lint": "run-s \"lint:*\"",
+    "lint:oxlint": "oxlint . --fix",
+    "lint:eslint": "eslint . --fix --cache",
+    "format": "prettier --write --experimental-cli src/"
   },
   "dependencies": {
     "vue": "^3.5.46"
   },
   "devDependencies": {
     "@tailwindcss/vite": "^4.3.5",
     "@types/node": "^26.6.6",
     "@vitejs/plugin-vue": "^6.0.11",
+    "@vue/eslint-config-typescript": "^14.9.0",
     "@vue/tsconfig": "^0.9.1",
+    "eslint": "^10.16.0",
+    "eslint-config-prettier": "^10.1.9",
+    "eslint-plugin-oxlint": "^1.97.0",
+    "eslint-plugin-vue": "^10.13.0",
+    "jiti": "^2.7.0",
+    "npm-run-all2": "^9.1.0",
+    "oxlint": "^1.97.0",
+    "prettier": "^3.10.2",
     "tailwindcss": "^4.3.5",
     "typescript": "~6.0.3",
     "vite": "^8.4.0",
     "vite-plugin-vue-devtools": "^8.2.1",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<details open><summary><code>tsconfig.node.json</code> — changed</summary>

```diff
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
-  "include": ["vite.config.ts"]
+  "include": ["vite.config.ts", "eslint.config.ts"]
 }
```

</details>

<!-- listing:end -->
