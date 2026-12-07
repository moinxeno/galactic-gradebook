# Chapter 01 — First grades on screen

> **Time:** about 1–1.5 h
> **Concepts:** [Vue reactivity](../concepts/04-vue-reactivity.md), [Debugging](../concepts/17-debugging.md)

## Where you stand

[Chapter 00](00-scaffold.md) is done: the dev container runs, `npm run dev` shows a heading, and
Tailwind works. `App.vue` contains nothing else.

## What's new

A list of hardcoded assessments in `App.vue`, plus average and distribution as `computed` — and
the Vue DevTools, so you can watch reactivity happen instead of believing it.

```mermaid
flowchart TD
  main["main.ts"] --> App["+ App.vue<br/>ref + 2 computed + watch"]
  vite["vite.config.ts<br/>+ vueDevTools()"]
  classDef new stroke-width:3px
  class App,vite new
```

## The path

1. **Write the state.** In `App.vue`, a `ref` with eight numbers:

   ```ts
   import { computed, ref, watch } from 'vue'

   // Hardcoded. Where the numbers really come from is chapter 04.
   const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
   ```

   In `<script setup>` you write `grades.value`; in the template just `grades`. Vue unwraps
   refs in the template for you — the most common source of confusion in the first week, so
   read [Vue reactivity](../concepts/04-vue-reactivity.md) if that sounds odd.

2. **Derive, don't store.** Average and distribution are `computed`:

   ```ts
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

   Returning `null` for an empty list instead of `NaN` is deliberate: `null` says "there is
   nothing", and the template can show `–`.

3. **Render it.** Heading, average, the list with `v-for`, the distribution. The full template
   is in the listing at the end of this chapter; the interesting line is

   ```vue
   <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
   ```

   `:key="index"` is a stopgap — chapter 03 shows why.

4. **Practice `.value`.** A button that calls `grades.value.push(3)`. Click it and watch average
   and distribution follow along without any extra work from you. That's exactly what
   `computed` is for.

5. **Add a `watch`** that logs the count to the console on every change:

   ```ts
   watch(
     () => grades.value.length,
     (count, previous) => {
       console.log(`grades: ${previous} -> ${count}`)
     },
   )
   ```

   The app doesn't need it. It's there so you see once when a watcher fires and when it
   doesn't: open the browser console (`Cmd+Option+I` → *Console*), click the button.

6. **Add the Vue DevTools — your second package.**

   ```bash
   npm install -D vite-plugin-vue-devtools
   ```

   In `vite.config.ts`: `import vueDevTools from 'vite-plugin-vue-devtools'` and
   `plugins: [vue(), vueDevTools(), tailwindcss()]`. Restart `npm run dev`. A small Vue logo
   appears at the bottom of the page; click it, select `App` in the component tree, and you see
   `grades`, `average` and `distribution` live. Click the button and watch them change. Change
   a number **in the DevTools** and watch the page follow. More on debugging, including
   breakpoints in `.vue` files: [Debugging](../concepts/17-debugging.md).

### Polish

The listing uses a handful of Tailwind classes. Type them in yourself rather than pasting —
that's how the vocabulary sticks:

- `space-y-6` on `<main>`: vertical space between all children, without a margin on each
- `tabular-nums` on numbers: all digits the same width, so columns don't jitter
- `flex flex-wrap gap-2` on the list: side by side, wrapping, with a gap
- on the button: `rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700` — note the
  `hover:` prefix, a *variant*. It applies the class only while the mouse is over it.

Background in [Styling and theming](../concepts/12-styling-tailwind.md#tailwind-basics).

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Numbers live in the source | there's no data model yet | [Chapter 04](04-seed-and-types.md) |
| `number` instead of `Grade` | a 7 would be legal here | [Chapter 04](04-seed-and-types.md) |
| Average is formatted in the template | the `formatAverage` function doesn't exist yet | [Chapter 04](04-seed-and-types.md) |
| `:key="index"` | the list has no IDs yet, and that bites you soon | [Chapter 03](03-raw-input.md) |
| Everything in one file | there's nothing to split out yet | [Chapter 02](02-first-component.md) |

## Review

- [ ] `npm run dev` shows the heading, average, grade list and distribution
- [ ] The button changes all three values at once
- [ ] The console logs `grades: 8 -> 9` on the first click
- [ ] Emptying the array in the source shows `–`, **not** `NaN`
- [ ] The Vue DevTools show `grades` in the `App` component
- [ ] `npm run type-check` is clean

## Commit

```bash
git add -A && git commit -m "feat: grade list with average and distribution"
```

## Further reading

- [Concepts: Vue reactivity](../concepts/04-vue-reactivity.md) — `ref`, `computed`, `watch`, template syntax
- [Concepts: Debugging](../concepts/17-debugging.md) — browser DevTools, Vue DevTools, breakpoints
- The rule everything here hangs on: *if a value can be derived, derive it.*

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/01-first-grades/`](../../../steps/01-first-grades/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/01-first-grades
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
  App.vue  ✎ changed
  main.ts
.gitignore
index.html
package-lock.json  ✎ changed  (generated)
package.json  ✎ changed
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts  ✎ changed
```

<details><summary><code>src/App.vue</code> — changed</summary>

```vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

// Hardcoded. Where the numbers really come from is chapter 04.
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

function addThree() {
  grades.value.push(3)
}

// Not needed by the app - it is here so you see once when a watcher fires.
watch(
  () => grades.value.length,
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
    "vite-plugin-vue-devtools": "^8.2.1",
    "vue-tsc": "^3.3.14"
  }
}
```

</details>

<details><summary><code>vite.config.ts</code> — changed</summary>

```ts
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools(), tailwindcss()],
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
