# Chapter 03 — Recording assessments, the raw way

> **Time:** about 0.5–1 h
> **Concepts:** [Vue reactivity](../concepts/04-vue-reactivity.md),
> [Components](../concepts/05-components.md)

## Where you stand

A grade list made of `GradeBadge` components, three metrics above it. The numbers come from a
hardcoded array.

## What's new

An input field and two buttons: add a grade, remove a grade. No validation yet — a 9 still
slips through here.

```mermaid
flowchart TD
  App["App.vue<br/>+ addGrade() / removeGrade()"] --> Badge["GradeBadge.vue"]
  App --> Tile["StatTile.vue"]
  classDef new stroke-width:3px
  class App new
```

## The path

1. **IDs instead of indexes.** Before you can remove anything, entries need a stable identity.
   `ref([1, 3, 2])` becomes:

   ```ts
   type Entry = { id: number; grade: number }

   let nextId = 1
   const entries = ref<Entry[]>([
     { id: nextId++, grade: 1 },
     { id: nextId++, grade: 3 },
     { id: nextId++, grade: 2 },
   ])
   ```

   And in the template, `:key="entry.id"`. Why this isn't a footnote is explained in
   [Vue reactivity](../concepts/04-vue-reactivity.md#lists): with `:key="index"`, the wrong row
   keeps its state when you delete an item.

2. **Input with `v-model`:**

   ```vue
   <script setup lang="ts">
   const input = ref('')

   function addGrade() {
     const value = Number(input.value)
     // Deliberately unvalidated - chapter 11 turns this into something solid.
     entries.value.push({ id: nextId++, grade: value })
     input.value = ''
   }

   function removeGrade(id: number) {
     entries.value = entries.value.filter((entry) => entry.id !== id)
   }
   </script>

   <template>
     <form @submit.prevent="addGrade">
       <input v-model="input" type="number" min="1" max="5" />
       <button type="submit">Add</button>
     </form>
   </template>
   ```

   `@submit.prevent` on a real `<form>` instead of `@click` on the button: that's the only way
   the Enter key in the field works.

3. **Remove via an emit.** Give `GradeBadge` a button and have it emit `remove` instead of
   placing the button next to it. That's the smallest useful exercise for emits:

   ```ts
   const emit = defineEmits<{
     remove: []
   }>()
   ```

   `remove: []` means: an event without payload. In the template, the button calls
   `emit('remove')`; in `App.vue` you listen with
   `<GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />`.

   The component doesn't remove anything itself. It announces what happened, and the parent
   decides — the counterpart to props being one-way.

4. **Grades become a `computed`.** Average, distribution and "most common" from chapter 02 keep
   working on a list of numbers. Give them one:

   ```ts
   const grades = computed(() => entries.value.map((entry) => entry.grade))
   ```

   The distribution needs one change: a 9 has no slot in `{ 1: 0, …, 5: 0 }`, and
   `undefined + 1` is `NaN`. Write `counts[grade] = (counts[grade] ?? 0) + 1`.

5. **Try the gap.** Type a `9` and hit Add. The distribution gets an entry that shouldn't be
   able to exist, and the average is nonsense. Remember what that looks like —
   [chapter 11](11-grade-input.md) is exactly what cleans it up.

### Polish

- The input: `w-20 rounded border border-slate-300 px-2 py-1` — narrow, rounded, a visible
  border. Form elements have almost no styling after Tailwind's reset (*Preflight*); without a
  border the field is invisible.
- `flex items-center gap-2` on the `<form>`: field and button on one line, vertically centered.
- The `×` in `GradeBadge` lives in the scoped CSS, with a `:hover` color — the same idea as
  Tailwind's `hover:` variant, written by hand.

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Any number is accepted | validation needs the `Grade` type and `parseGrade` | [Chapter 11](11-grade-input.md) |
| The input is a bare `<input>` | a dedicated component only pays off at ten fields | [Chapter 11](11-grade-input.md) |
| Grades aren't attached to anything — no subject, no person | the data model is still missing | [Chapter 04](04-seed-and-types.md) |
| The add/remove UI itself is throwaway | it exercises `v-model` and emits; from chapter 04 on every grade belongs to a person, entered row by row | [Chapter 04](04-seed-and-types.md), [Chapter 10](10-grades-store-and-draft.md) |
| `let nextId` as a module-level counter | real IDs come from the seed | [Chapter 04](04-seed-and-types.md) |
| Everything's gone on reload | persistence gets its own chapter | [Chapter 12](12-localstorage-composable.md) |

## Review

- [ ] Add appends to the list, clears the field, and updates every metric
- [ ] Remove hits **the** row you clicked — including the one in the middle
- [ ] The Enter key in the field triggers Add
- [ ] A `9` slips through (that's the expected state here, not a bug)
- [ ] `npm run type-check` and `npm run lint` are clean

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "feat: add and remove grades"
```

## Further reading

- [Concepts: Vue reactivity](../concepts/04-vue-reactivity.md) — `v-for`, `:key`, event modifiers
- [Concepts: Components](../concepts/05-components.md) — emits

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/03-raw-input/`](../../../steps/03-raw-input/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/03-raw-input
```

**2 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    GradeBadge.vue  ✎ changed
    StatTile.vue
  App.vue  ✎ changed
  main.ts
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html
package-lock.json  (generated)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

<details><summary><code>src/components/GradeBadge.vue</code> — changed</summary>

```vue
<script setup lang="ts">
defineProps<{
  grade: number | null
}>()

// A component never changes its parent's data. It announces what happened,
// and the parent decides. `remove: []` means: an event without payload.
const emit = defineEmits<{
  remove: []
}>()
</script>

<template>
  <span class="badge">
    {{ grade === null ? '–' : grade }}
    <button type="button" class="remove" aria-label="Remove" @click="emit('remove')">×</button>
  </span>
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
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  border-radius: 0.5rem;
  padding: 0.25rem 0.5rem;
  background: #e2e8f0;
  font-variant-numeric: tabular-nums;
}

.remove {
  color: #64748b;
}

.remove:hover {
  color: #dc2626;
}
</style>
```

</details>

<details><summary><code>src/App.vue</code> — changed</summary>

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import GradeBadge from './components/GradeBadge.vue'
import StatTile from './components/StatTile.vue'

// Every entry gets a stable identity - the prerequisite for removing one.
type Entry = { id: number; grade: number }

// A module-level counter. Real IDs come from the seed in chapter 04.
let nextId = 1
const entries = ref<Entry[]>([
  { id: nextId++, grade: 1 },
  { id: nextId++, grade: 3 },
  { id: nextId++, grade: 2 },
  { id: nextId++, grade: 5 },
  { id: nextId++, grade: 2 },
])

const grades = computed(() => entries.value.map((entry) => entry.grade))

const average = computed(() => {
  if (grades.value.length === 0) return null
  const sum = grades.value.reduce((a, b) => a + b, 0)
  return sum / grades.value.length
})

const distribution = computed(() => {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  // `?? 0`: a 9 has no slot yet. Without it, 9 would become NaN.
  for (const grade of grades.value) counts[grade] = (counts[grade] ?? 0) + 1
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

const input = ref('')

function addGrade() {
  const value = Number(input.value)
  // Deliberately unvalidated - chapter 11 turns this into something solid.
  entries.value.push({ id: nextId++, grade: value })
  input.value = ''
}

function removeGrade(id: number) {
  entries.value = entries.value.filter((entry) => entry.id !== id)
}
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

    <!-- A real <form> with @submit.prevent: only then does Enter in the field work. -->
    <form class="flex items-center gap-2" @submit.prevent="addGrade">
      <input
        v-model="input"
        type="number"
        min="1"
        max="5"
        aria-label="New grade"
        class="w-20 rounded border border-slate-300 px-2 py-1"
      />
      <button type="submit" class="rounded bg-slate-800 px-4 py-1.5 text-white hover:bg-slate-700">
        Add
      </button>
    </form>

    <ul class="flex flex-wrap gap-2">
      <!-- The key is the ID, not the index: removing from the middle stays correct. -->
      <li v-for="entry in entries" :key="entry.id">
        <GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />
      </li>
    </ul>

    <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
      {{ grade }}: {{ count }}×
    </p>
  </main>
</template>
```

</details>

<!-- listing:end -->
