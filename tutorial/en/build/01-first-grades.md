# Chapter 01 — First grades on screen

> **Time:** about 1–1.5 h
> **Concepts:** [Vue reactivity](../concepts/04-vue-reactivity.md), [Debugging](../concepts/17-debugging.md)

## Where you stand

You finished [chapter 00](00-scaffold.md), so your dev container runs, `npm run dev` serves a page
with a heading, and Tailwind styles it. Apart from that heading, `App.vue` is still empty.

## What's new

In this chapter you put a first list of grades on the screen. The grades are written directly into
`App.vue`, and Vue calculates their average and their distribution for you. You also install the
Vue DevTools, which let you look inside the running app and watch these values change.

```mermaid
flowchart TD
  main["main.ts"] --> App["+ App.vue<br/>ref + 2 computed + watch"]
  vite["vite.config.ts<br/>+ vueDevTools()"]
  classDef new stroke-width:3px
  class App,vite new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 01` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 01 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

> **How to read the code blocks.** The bold line above each block names its file: ★ new, ✎ changed.
> What is already in your file shows you the place; `…` stands for code you leave alone. Details in
> the [chapter overview](README.md#snapshots-the-code-after-every-chapter).

1. **Write the state.** We start with the data, because everything else on the page will be
   calculated from it. In the `<script setup>` block of `App.vue`, create a `ref` that holds eight
   grades:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```ts
   <script setup lang="ts">
   import { computed, ref, watch } from 'vue'

   // Hardcoded. Where the numbers really come from is chapter 04.
   const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
   ```

   We wrap the array in `ref` so that Vue can notice when it changes. A plain array would be shown
   once, and the page would never learn about later changes. The wrapper has one consequence that
   confuses almost everyone during the first week: inside `<script setup>` you reach the array
   through `grades.value`, while in the template you simply write `grades`, because Vue unwraps
   refs there for you. If that sounds odd, the page on
   [Vue reactivity](../concepts/04-vue-reactivity.md) explains it in more detail.

2. **Derive, don't store.** The average and the distribution both follow from the list of grades.
   Instead of saving them in variables of their own, which we would then have to keep up to date by
   hand, we describe how to calculate them and let Vue do the rest. That is what `computed` does:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```ts
   const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])

   // Derived values are computed, never stored: they follow `grades` on their own.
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
   ```

   A computed value is recalculated only when something it reads has changed, so it can never fall
   out of step with `grades`.

   Two details in this code are deliberate. For an empty list, `average` returns `null`. Without
   that check we would divide zero by zero and show `NaN` to the user, whereas `null` clearly says
   that there is nothing to average, and the template can display `–` instead. In `distribution`,
   we start with all five grades set to zero, so that a grade nobody received still appears in the
   result.

3. **Render it.** Now that the values exist, you can show them. The template needs a heading, the average, the list of grades and the distribution. Below `</script>`, write the template:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```vue
     (count, previous) => {
       console.log(`grades: ${previous} -> ${count}`)
     },
   )
   </script>

   <template>
     <main class="mx-auto max-w-3xl space-y-6 p-8">
       <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>

       <p class="text-lg">
         Average:
         <strong class="tabular-nums">{{ average === null ? '–' : average.toFixed(1) }}</strong>
         <span class="text-slate-500">({{ grades.length }} grades)</span>
       </p>

       <ul class="flex flex-wrap gap-2">
         <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
       </ul>

       <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
         {{ grade }}: {{ count }}×
       </p>

       <button
         type="button"
         class="rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
         @click="addThree"
       >
         Add a 3
       </button>
     </main>
   </template>
   ```

   The following line is worth a closer look:

   <!-- example -->
   ```vue
   <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
   ```

   `v-for` repeats the `<li>` once for every grade. The `:key` attribute gives Vue a way to
   recognise each item again after the list has changed. Using the position in the list as the key
   is only a temporary solution, since positions shift as soon as items are removed.
   [Chapter 03](03-raw-input.md) shows what goes wrong and how to fix it.

4. **Practice `.value`.** A page that never changes cannot show you reactivity, so give it a way
   to change. The template above already has a button labelled *Add a 3*. Its click handler,
   `addThree`, calls `grades.value.push(3)`. Write the function in the script, below `distribution`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```ts
     for (const grade of grades.value) counts[grade] += 1
     return counts
   })

   function addThree() {
     grades.value.push(3)
   }
   ```

   When you click it, the list grows, and the average and the distribution
   update along with it. You did not write any code to refresh them: Vue knows that both computed values read `grades`, and it recalculates them for you.

   **Try it:** change `grades.value.push(3)` to `grades.push(3)`, save and click the button. Read the
   error in the browser console, and ask yourself why the template can say `grades` while the script
   needs `grades.value`. Put the `.value` back afterwards.

5. **Add a `watch`.** Sometimes you do not want to calculate a value but to *do* something when a
   value changes, such as saving data or writing a log message. That is the job of `watch`. Add one
   that logs the number of grades to the console:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/01-first-grades/src/App.vue -->
   ```ts
     grades.value.push(3)
   }

   // Not needed by the app - it is here so you see once when a watcher fires.
   watch(
     () => grades.value.length,
     (count, previous) => {
       console.log(`grades: ${previous} -> ${count}`)
     },
   )
   ```

   The first argument tells Vue what to observe. We pass a function that returns the length,
   because the number of grades is all we are interested in here. The second argument is the code
   that runs after that number has changed.

   The app itself does not need this watcher. It is here so that you can see for yourself when a
   watcher runs and when it does not. Open the browser console (`Cmd+Option+I`, then the *Console*
   tab) and click the button. Nothing is logged when the page loads, and one line appears for every
   click.

6. **Add the Vue DevTools, your second package.** So far you have judged what happens from what the
   page shows. The Vue DevTools let you look at the state directly, which will save you a lot of
   guessing later. Install them like this:

   ```bash
   npm install -D vite-plugin-vue-devtools
   ```

   We use `-D` because this is a tool for development only; your users will never need it. To activate the plugin, open `vite.config.ts` and add the import and the plugin:

   **✎ `vite.config.ts`** — changed
   <!-- from: tutorial/steps/01-first-grades/vite.config.ts -->
   ```ts
   import tailwindcss from '@tailwindcss/vite'
   import vue from '@vitejs/plugin-vue'
   import { defineConfig } from 'vite'
   import vueDevTools from 'vite-plugin-vue-devtools'

   // https://vite.dev/config/
   export default defineConfig({
     plugins: [vue(), vueDevTools(), tailwindcss()],
   ```

   Then restart `npm run dev`.

   A small Vue logo now appears at the bottom of the page. Click it and select `App` in the
   component tree, where you will see `grades`, `average` and `distribution` with their current
   values. Click your button and watch all three change. Then try the opposite direction: edit one
   of the numbers **in the DevTools**, and the page follows immediately. The page on
   [Debugging](../concepts/17-debugging.md) shows what else these tools can do, including how to
   set breakpoints in `.vue` files.

### Polish

The template above styles the page with a handful of Tailwind classes. We recommend typing them yourself instead of pasting them, because that is how this vocabulary sticks.

- On `<main>`, `space-y-6` puts vertical space between all of its children, so you do not have to
  add a margin to each of them.
- On the numbers, `tabular-nums` gives every digit the same width, which keeps them from shifting
  sideways when they change.
- On the list, `flex flex-wrap gap-2` places the grades next to each other, lets them wrap onto a
  new line when space runs out, and keeps a gap between them.
- On the button, use `rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700`. The `hover:`
  prefix is called a *variant*: it applies the class only while the mouse is over the button, which
  tells the user that the element can be clicked.

You can read more about how these classes work in
[Styling and theming](../concepts/12-styling-tailwind.md#tailwind-basics).

## What's still simplified

This first version takes several shortcuts on purpose. Each of them is cleaned up in a later
chapter.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| The grades are written into the source code. | We do not have a data model yet. | [Chapter 04](04-seed-and-types.md) |
| The grades are typed as plain `number`, not as `Grade`. | Nothing here creates an invalid value, although a 7 would be accepted. | [Chapter 04](04-seed-and-types.md) |
| The template formats the average itself. | The `formatAverage` function does not exist yet. | [Chapter 04](04-seed-and-types.md) |
| The list uses `:key="index"`. | The grades have no IDs yet, and we never remove one. | [Chapter 03](03-raw-input.md) |
| Everything lives in one file. | There is not enough code to split up. | [Chapter 02](02-first-component.md) |

## Review

Before you move on, check that your app behaves as follows.

- [ ] After starting `npm run dev`, the page shows the heading, the average, the list of grades and
      the distribution.
- [ ] Clicking the button updates the list, the average and the distribution at the same time.
- [ ] On the first click, the console logs `grades: 8 -> 9`.
- [ ] When you empty the array in the source code, the average is shown as `–` and **not** as
      `NaN`.
- [ ] The Vue DevTools show `grades` inside the `App` component.
- [ ] `npm run type-check` finishes without errors.
- [ ] You can explain when `computed` is right and when `watch` is.
- [ ] You have set a breakpoint in a `.vue` file and stepped through a function.
- [ ] You have changed a `ref` in the Vue DevTools and watched the page follow, and you can find the
      component that renders a given element.

## Commit

Your app works, so this is a good moment to save it. A commit gives you a state you can return to
if something breaks in the next chapter.

```bash
git add -A && git commit -m "feat: grade list with average and distribution"
```

## Further reading

- [Concepts: Vue reactivity](../concepts/04-vue-reactivity.md) explains `ref`, `computed`, `watch`
  and the template syntax in depth.
- [Concepts: Debugging](../concepts/17-debugging.md) introduces the browser DevTools, the Vue
  DevTools and breakpoints.

If you remember only one thing from this chapter, let it be this rule: *if a value can be derived,
derive it.*
- [How-to: Track down a bug](../how-to/track-down-a-bug.md), for when something doesn't work.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/01-first-grades/`](../../steps/01-first-grades/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 01
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/01-first-grades
```

**4 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  App.vue ............ ✎ changed
  main.ts
.gitignore
index.html
package-lock.json .... ✎ changed  (generated)
package.json ......... ✎ changed
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts ....... ✎ changed
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-// Empty for now. Chapter 01 fills it with the first grades.
+import { computed, ref, watch } from 'vue'
+
+// Hardcoded. Where the numbers really come from is chapter 04.
+const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
+
+// Derived values are computed, never stored: they follow `grades` on their own.
+const average = computed(() => {
+  if (grades.value.length === 0) return null
+  const sum = grades.value.reduce((a, b) => a + b, 0)
+  return sum / grades.value.length
+})
+
+const distribution = computed(() => {
+  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
+  for (const grade of grades.value) counts[grade] += 1
+  return counts
+})
+
+function addThree() {
+  grades.value.push(3)
+}
+
+// Not needed by the app - it is here so you see once when a watcher fires.
+watch(
+  () => grades.value.length,
+  (count, previous) => {
+    console.log(`grades: ${previous} -> ${count}`)
+  },
+)
 </script>
 
 <template>
-  <main class="mx-auto max-w-3xl p-8">
+  <main class="mx-auto max-w-3xl space-y-6 p-8">
     <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
-    <p class="mt-2 text-slate-500">The project runs. Tailwind works.</p>
+
+    <p class="text-lg">
+      Average:
+      <strong class="tabular-nums">{{ average === null ? '–' : average.toFixed(1) }}</strong>
+      <span class="text-slate-500">({{ grades.length }} grades)</span>
+    </p>
+
+    <ul class="flex flex-wrap gap-2">
+      <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
+    </ul>
+
+    <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
+      {{ grade }}: {{ count }}×
+    </p>
+
+    <button
+      type="button"
+      class="rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
+      @click="addThree"
+    >
+      Add a 3
+    </button>
   </main>
 </template>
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
+    "vite-plugin-vue-devtools": "^8.2.1",
     "vue-tsc": "^3.3.14"
   }
 }
```

</details>

<details open><summary><code>vite.config.ts</code> — changed</summary>

```diff
 import tailwindcss from '@tailwindcss/vite'
 import vue from '@vitejs/plugin-vue'
 import { defineConfig } from 'vite'
+import vueDevTools from 'vite-plugin-vue-devtools'
 
 // https://vite.dev/config/
 export default defineConfig({
-  plugins: [vue(), tailwindcss()],
+  plugins: [vue(), vueDevTools(), tailwindcss()],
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
