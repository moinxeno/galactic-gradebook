# Chapter 03 — Recording assessments, the raw way

> **Time:** about 0.5–1 h
> **Concepts:** [Vue reactivity](../concepts/04-vue-reactivity.md),
> [Components](../concepts/05-components.md)

## Where you stand

Your page shows a list of `GradeBadge` components with three key figures above it. The numbers still
come from an array that is written into the source code.

## What's new

Now the user gets to change the data. You add an input field and two actions, one to add a grade and
one to remove it. The input is not properly validated yet, and we will look at what slips through.

```mermaid
flowchart TD
  App["App.vue<br/>+ addGrade() / removeGrade()"] --> Badge["GradeBadge.vue"]
  App --> Tile["StatTile.vue"]
  classDef new stroke-width:3px
  class App new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 03` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 03 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Give every entry an ID.** Before you can remove entries, each one needs an identity that stays
   the same when the list changes. Instead of a list of plain numbers, you now keep a list of objects. Open `src/App.vue` and change the start of the script. The last line derives the list of plain numbers from the entries, which step 4 explains:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/03-raw-input/src/App.vue -->
   ```ts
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
   ```

   In the template, use `:key="entry.id"`. This is more than a detail. With `:key="index"`, deleting
   an item can leave Vue holding on to the state of the wrong row, because every following item moves
   up one position. The page on [Vue reactivity](../concepts/04-vue-reactivity.md#lists) explains
   why.

2. **Connect an input with `v-model`.** `v-model` keeps a variable and a form field in sync in both
   directions: what the user types ends up in the variable, and a change to the variable appears in
   the field.

   Add the state of the field and the two functions at the end of the script in `src/App.vue`, below `mostCommon`:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/03-raw-input/src/App.vue -->
   ```vue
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
   ```

   Then, in the template of `src/App.vue`, put the form above the list and use the ID as the key:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/03-raw-input/src/App.vue -->
   ```vue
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
   ```

   Notice that the function clears the field after adding the grade, so the user can type the next
   one right away. Notice also that we put `@submit.prevent` on a real `<form>` instead of `@click`
   on the button. Only a form reacts to the Enter key in the field, and `.prevent` stops the browser
   from reloading the page when the form is submitted.

3. **Remove entries with an emit.** Give `GradeBadge` a button, and let the component announce a
   `remove` event when it is clicked. This is the smallest useful exercise for emits:

   Open `src/components/GradeBadge.vue` and change it like this:

   **✎ `src/components/GradeBadge.vue`** — changed
   <!-- from: tutorial/steps/03-raw-input/src/components/GradeBadge.vue -->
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
   …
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
   ```

   The entry `remove: []` declares an event that carries no data. In the template, the button calls
   `emit('remove')`, and `App.vue` listens with
   `<GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />`.

   Notice that the badge does not remove anything itself. It only reports what happened, and the
   parent, which owns the list, decides what to do about it. This is the counterpart of props flowing
   in one direction.

4. **Derive the list of grades again.** The average, the distribution and the most common grade from
   chapter 02 all work on a list of plain numbers. Rather than rewriting them, derive such a list from your entries. You wrote that line in step 1: the `grades` computed.

   The distribution needs one small change. A value outside the range from 1 to 5 has no slot in
   `{ 1: 0, …, 5: 0 }`, and adding 1 to `undefined` gives `NaN`. Writing
   `counts[grade] = (counts[grade] ?? 0) + 1` avoids that:

   **✎ `src/App.vue`**
   <!-- from: tutorial/steps/03-raw-input/src/App.vue -->
   ```ts
     const sum = grades.value.reduce((a, b) => a + b, 0)
     return sum / grades.value.length
   })

   const distribution = computed(() => {
     const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
     // `?? 0`: a 9 has no slot yet. Without it, 9 would become NaN.
     for (const grade of grades.value) counts[grade] = (counts[grade] ?? 0) + 1
   ```

5. **Find the gap.** First type a `9` and press *Add*. The browser stops you and shows a message,
   because the field declares `min="1"` and `max="5"`. That can feel like validation, but it is only
   a convenience of the browser. Now leave the field empty and press *Add*. An empty field passes the
   browser's check, `Number('')` turns it into `0`, and a grade of 0 appears in your list. The
   distribution gains an entry that should not be able to exist, and the average is wrong.

   Your own code has not checked anything at any point. Remember what this looks like, because
   [chapter 11](11-grade-input.md) fixes it properly.

   **Try it:** in `removeGrade`, replace the `filter` with `entries.value.splice(id, 1)`. Add a few
   grades and remove the third badge, then another one. Which badge disappears, and why is an ID not
   the same as a position? Put the `filter` back afterwards.

### Polish

The input field uses `w-20 rounded border border-slate-300 px-2 py-1`, which makes it narrow, rounded
and visible. The border is important: Tailwind's base reset, called *Preflight*, removes most of the
browser's default styling from form elements, so a field without a border would be hard to find. On
the `<form>`, `flex items-center gap-2` places the field and the button on one line and centres them
vertically. The `×` button in `GradeBadge` is styled in the scoped CSS and changes its colour on
`:hover`. This is the same idea as Tailwind's `hover:` variant, only written by hand.

## What's still simplified

This version is deliberately rough. The table shows which shortcuts it takes and where they are
resolved.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| The code accepts any number, including 0. | Proper validation needs the `Grade` type and a `parseGrade` function. | [Chapter 11](11-grade-input.md) |
| The input is a bare `<input>`. | A separate component only pays off when there are ten fields. | [Chapter 11](11-grade-input.md) |
| The grades belong to no subject and no person. | The data model is still missing. | [Chapter 04](04-seed-and-types.md) |
| The interface for adding and removing is temporary. | It lets you practise `v-model` and emits. From chapter 04 on, every grade belongs to a person and is entered row by row. | [Chapter 04](04-seed-and-types.md), [Chapter 10](10-grades-store-and-draft.md) |
| A counter called `nextId` creates the IDs. | Real IDs will come from the seed data. | [Chapter 04](04-seed-and-types.md) |
| Everything is lost when you reload. | Saving data gets a chapter of its own. | [Chapter 12](12-localstorage-composable.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] *Add* appends the grade to the list, clears the field and updates every key figure.
- [ ] Removing deletes exactly **the** row you clicked, including one from the middle of the list.
- [ ] Pressing Enter in the field has the same effect as the *Add* button.
- [ ] Pressing *Add* with an empty field adds a `0`. This is expected at this stage and not a bug in
      your work.
- [ ] `npm run type-check` and `npm run lint` finish without errors.

## Commit

Your app works and can now change its data, so save this state before you continue.

```bash
git add -A && git commit -m "feat: add and remove grades"
```

## Further reading

- [Concepts: Vue reactivity](../concepts/04-vue-reactivity.md) explains `v-for`, `:key` and event
  modifiers.
- [Concepts: Components](../concepts/05-components.md) explains emits.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/03-raw-input/`](../../steps/03-raw-input/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 03
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/03-raw-input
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
    GradeBadge.vue ... ✎ changed
    StatTile.vue
  App.vue ............ ✎ changed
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

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details open><summary><code>src/components/GradeBadge.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 defineProps<{
   grade: number | null
 }>()
+
+// A component never changes its parent's data. It announces what happened,
+// and the parent decides. `remove: []` means: an event without payload.
+const emit = defineEmits<{
+  remove: []
+}>()
 </script>
 
 <template>
-  <span class="badge">{{ grade === null ? '–' : grade }}</span>
+  <span class="badge">
+    {{ grade === null ? '–' : grade }}
+    <button type="button" class="remove" aria-label="Remove" @click="emit('remove')">×</button>
+  </span>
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
+  align-items: center;
   justify-content: center;
+  gap: 0.25rem;
   border-radius: 0.5rem;
   padding: 0.25rem 0.5rem;
   background: #e2e8f0;
   font-variant-numeric: tabular-nums;
+}
+
+.remove {
+  color: #64748b;
+}
+
+.remove:hover {
+  color: #dc2626;
 }
 </style>
```

</details>

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed, ref } from 'vue'
 import GradeBadge from './components/GradeBadge.vue'
 import StatTile from './components/StatTile.vue'
 
-// Hardcoded. Where the numbers really come from is chapter 04.
-const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])
+// Every entry gets a stable identity - the prerequisite for removing one.
+type Entry = { id: number; grade: number }
 
+// A module-level counter. Real IDs come from the seed in chapter 04.
+let nextId = 1
+const entries = ref<Entry[]>([
+  { id: nextId++, grade: 1 },
+  { id: nextId++, grade: 3 },
+  { id: nextId++, grade: 2 },
+  { id: nextId++, grade: 5 },
+  { id: nextId++, grade: 2 },
+])
+
+const grades = computed(() => entries.value.map((entry) => entry.grade))
+
 const average = computed(() => {
   if (grades.value.length === 0) return null
   const sum = grades.value.reduce((a, b) => a + b, 0)
   return sum / grades.value.length
 })
 
 const distribution = computed(() => {
   const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
-  for (const grade of grades.value) counts[grade] += 1
+  // `?? 0`: a 9 has no slot yet. Without it, 9 would become NaN.
+  for (const grade of grades.value) counts[grade] = (counts[grade] ?? 0) + 1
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
+
+const input = ref('')
+
+function addGrade() {
+  const value = Number(input.value)
+  // Deliberately unvalidated - chapter 11 turns this into something solid.
+  entries.value.push({ id: nextId++, grade: value })
+  input.value = ''
+}
+
+function removeGrade(id: number) {
+  entries.value = entries.value.filter((entry) => entry.id !== id)
+}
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
 
+    <!-- A real <form> with @submit.prevent: only then does Enter in the field work. -->
+    <form class="flex items-center gap-2" @submit.prevent="addGrade">
+      <input
+        v-model="input"
+        type="number"
+        min="1"
+        max="5"
+        aria-label="New grade"
+        class="w-20 rounded border border-slate-300 px-2 py-1"
+      />
+      <button type="submit" class="rounded bg-slate-800 px-4 py-1.5 text-white hover:bg-slate-700">
+        Add
+      </button>
+    </form>
+
     <ul class="flex flex-wrap gap-2">
-      <li v-for="(grade, index) in grades" :key="index">
-        <GradeBadge :grade="grade" />
+      <!-- The key is the ID, not the index: removing from the middle stays correct. -->
+      <li v-for="entry in entries" :key="entry.id">
+        <GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />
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
