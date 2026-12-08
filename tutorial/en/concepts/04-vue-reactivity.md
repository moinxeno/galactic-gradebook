# 04 — Vue: reactivity and templates

> **Time:** about 1.5–2 hours · lots of reading, little typing

## Goal

You understand how a single-file component is built, know the difference between `ref`,
`computed` and `watch`, and can write a template. The result is your first own screen running
in the app.

---

## The basic idea

Vue is **declarative**: you describe what the interface should look like for a given state.
When the state changes, Vue updates the affected parts of the DOM.

> **Not what you're used to**
> No `document.querySelector`, no `element.textContent = ...`. You don't touch the DOM. You
> change a variable and Vue takes care of the rest. If you write `querySelector` in a Vue app,
> something else is almost always wrong.

## The single-file component

<!-- example -->
```vue
<script setup lang="ts">
import { ref, computed } from 'vue'

const counter = ref(0)
const doubled = computed(() => counter.value * 2)

function increment() {
  counter.value += 1
}
</script>

<template>
  <p>{{ counter }} × 2 = {{ doubled }}</p>
  <button @click="increment">More</button>
</template>

<style scoped>
p { font-weight: 600; }
</style>
```

Three blocks: logic, markup, style — for **one** component, in **one** file.

`<script setup>` is the short form of the Composition API. The code inside runs once, when the
component is created. Everything you declare at its top level is visible in the template — no
`return`, no `this`.

`<style scoped>` limits the styles to this component; Vue attaches a unique attribute to the
elements for that. (In this project we mostly use Tailwind instead of `scoped`, see
[Styling and theming](12-styling-tailwind.md).)

## `ref` — mutable state

<!-- example -->
```ts
const counter = ref(0)
counter.value += 1          // in the script: .value
```

<!-- example -->
```vue
<p>{{ counter }}</p>        <!-- in the template: without .value -->
```

`ref` wraps a value in an object with a `.value` field. Only that way can Vue notice you
reading or writing it — a plain variable couldn't be observed.

> **Vue pitfall number one:** forgetting `.value` in the script. `counter += 1` is a type
> error, but `if (counter)` is always true (an object is truthy) and fails silently. In the
> **template** Vue unwraps automatically — there `counter.value` would be wrong.

### `ref` or `reactive`?

<!-- example -->
```ts
const a = ref({ name: 'Weber' })      // a.value.name
const b = reactive({ name: 'Weber' }) // b.name
```

**Use `ref`.** Always. `reactive` only works with objects, loses its reactivity when
destructured, and can't be replaced wholesale (`b = {...}` breaks the link). A `ref` can hold
anything and is replaceable as a whole. The single rule "everything is a `ref`, `.value` in the
script" spares you an entire class of bugs.

## `computed` — derived state

<!-- example -->
```ts
const grades = ref<Grade[]>([1, 2, 3])
const average = computed(() => grades.value.reduce((a, b) => a + b, 0) / grades.value.length)
```

A `computed` is **read-only**, **cached**, and recomputes only when one of its sources changes.

Rule of thumb: **if a value can be derived from other state, derive it.** Keeping it in a
separate `ref` as well and updating it by hand is the second big source of bugs in Vue apps.

<!-- example -->
```ts
// Wrong: two sources of truth
const grades = ref([1, 2])
const count = ref(2)     // has to be maintained everywhere

// Right
const count = computed(() => grades.value.length)
```

Arithmetic in the template? Only for trivia. `{{ a + b }}` is fine, anything larger belongs in
a `computed` — in the template it would run on **every** render.

## `watch` — reacting to changes

`computed` is for *values*. `watch` is for *side effects*: saving something, reloading
something, resetting something.

<!-- example -->
```ts
watch(searchText, (next, previous) => { ... })

// On a derived value: as a getter function
watch(() => props.subjectId, load, { immediate: true })

// Several sources
watch([a, b], ([nextA, nextB]) => { ... })

// Noticing nested changes
watch(gradeBook, save, { deep: true })
```

The options you'll need:

- **`immediate: true`** — run once right away, not only on the next change.
- **`deep: true`** — report changes *inside* an object too. Without it the watcher fires only
  when the whole reference is replaced.

> **Pitfall:** `watch(props.subjectId, ...)` does not work. You're passing the current *value*,
> not the source. It has to be `watch(() => props.subjectId, ...)` — a getter Vue can evaluate
> again.

`watchEffect(fn)` collects its dependencies automatically from whatever `fn` reads. Convenient,
but less explicit; to begin with, `watch` is the better choice.

## Template syntax

<!-- example -->
```vue
{{ expression }}                          <!-- text -->
<img :src="path" :alt="description">      <!-- bind an attribute (v-bind) -->
<button @click="increment">               <!-- event (v-on) -->
<input v-model="text">                    <!-- two-way binding -->
```

`:` is shorthand for `v-bind:`, `@` for `v-on:`.

### Conditions

<!-- example -->
```vue
<p v-if="isLoading">Loading …</p>
<p v-else-if="error">{{ error }}</p>
<p v-else>Done</p>

<p v-show="visible">always in the DOM, only hidden via CSS</p>
```

`v-if` really creates and removes elements. `v-show` only toggles `display`. If something
changes often, `v-show` is cheaper; otherwise `v-if`.

### Lists

<!-- example -->
```vue
<li v-for="subject in subjects" :key="subject.id">{{ subject.name }}</li>
<li v-for="(subject, index) in subjects" :key="subject.id">{{ index }}: {{ subject.name }}</li>
<li v-for="(value, key) in object" :key="key">…</li>
```

**`:key` is mandatory** and must be stable and unique. Use the ID, not the index — otherwise
Vue matches the wrong DOM nodes when inserting or deleting, and input fields keep values from
the wrong row. You'd notice exactly that in the assessment table immediately.

Never put `v-if` and `v-for` on the same element. Filter in a `computed` instead:

<!-- example -->
```ts
const open = computed(() => subjects.value.filter((s) => !s.done))
```

### Classes and styles

<!-- example -->
```vue
<div :class="['always', active && 'active', error ? 'red' : 'grey']">
<div :class="{ active: isActive, error: hasError }">
<div :style="{ height: `${percent}%` }">
```

An inline `:style` is right when the value is **computed** (a bar height). For everything else:
classes.

### Event modifiers

<!-- example -->
```vue
<form @submit.prevent="submit">   <!-- no event.preventDefault() needed -->
<div @click.stop="…">             <!-- stopPropagation -->
<input @keyup.enter="…">
```

## Lifecycle

A component goes through a fixed sequence, and you can hook into it:

| Moment | What exists | Hook |
| --- | --- | --- |
| `<script setup>` runs | props, your refs — **no DOM yet** | (the code itself) |
| first render is in the page | the DOM, template refs | `onMounted` |
| reactive data changed, DOM updated | the new DOM | `onUpdated` (rarely needed) |
| component is removed | everything, one last time | `onUnmounted` |

<!-- example -->
```ts
import { onMounted, onUnmounted } from 'vue'

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') close()
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
```

Three rules of thumb:

- **Code that doesn't need the DOM goes straight into `<script setup>`**, not into `onMounted`.
  Initial values, `computed`, `watch` — all of that belongs at the top level.
- **Whatever you register yourself you unregister yourself.** Timers, `addEventListener` on
  `window` or `document`, a `ResizeObserver`: each needs its counterpart in `onUnmounted`,
  otherwise it keeps running after the component is gone — a leak, and often a bug, because the
  handler touches state nobody displays any more. `watch`, `watchEffect` and `computed` clean up
  after themselves.
- **Hooks are called synchronously during setup**, not inside an `if`, a `setTimeout` or after an
  `await`. Vue ties them to the component that is being set up *right now*.

## Async data

The gradebook has no backend, so it never waits for data. Most real apps do. The pattern is
always the same: three pieces of state, and the template shows one of them.

<!-- example -->
```ts
import { onMounted, ref } from 'vue'

const subjects = ref<Subject[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    const response = await fetch('/api/subjects')
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    subjects.value = await response.json()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    loading.value = false
  }
})
```

<!-- example -->
```vue
<p v-if="loading">Loading …</p>
<p v-else-if="error" role="alert">Couldn't load: {{ error }}</p>
<EmptyState v-else-if="subjects.length === 0" title="No subjects" />
<ul v-else>…</ul>
```

- **Four states, not two.** Loading, error, empty and data. The empty case is the one that gets
  forgotten — and then the page shows a table header with nothing under it.
- **`fetch` doesn't throw on 404 or 500.** Only network failures reject. Checking
  `response.ok` is your job.
- **Data that depends on a prop or route param** belongs in a `watch` with `{ immediate: true }`
  instead of `onMounted` — otherwise navigating from `/subjects/a` to `/subjects/b` reuses the
  component and nothing reloads.
- **`await` at the top level of `<script setup>`** works too, but makes the component *async*:
  it then only renders inside a `<Suspense>` boundary. For a first app the explicit
  `loading` ref is easier to follow.

When several components need the same data, the fetch moves into a Pinia store action or a
composable — the three refs travel with it.

---

## Your task

Build a first screen — still without router, store or sign-in. Replace the contents of
`src/App.vue`:

1. A `ref` with a few hard-coded grades (`[1, 3, 2, 5]`).
2. A `computed` for the average that returns `null` for an empty list.
3. A `computed` for the distribution (how often each grade occurs).
4. An input with `v-model` and a button that adds the grade.
5. A `v-for` list of the grades with `:key`, each with a button to remove it.
6. A `watch` that logs the count to the console on every change.

Once that runs you have the building blocks the rest of the app is made of.

## Pitfalls

| Symptom | Cause |
| --- | --- |
| Value doesn't change | forgot `.value` in the script |
| `[object Object]` in the template | *added* `.value` in the template |
| Wrong row keeps the input | `:key="index"` instead of `:key="subject.id"` |
| `watch` never fires | passed a value instead of a getter |
| `watch` doesn't fire on nested changes | `deep: true` missing |
| List doesn't update | mutated the array where an assignment was needed |

## Self-check

- [ ] Adding a grade updates list, average and distribution at once
- [ ] An empty list shows `–` instead of `NaN`
- [ ] You can explain when `computed` and when `watch` is right
- [ ] The browser updates without a reload (otherwise see [Setup](00-setup.md), `usePolling`)

## In the reference

- `reference/src/components/GradeInput.vue` — a `ref` plus two `watch`es in both directions
- `reference/src/composables/useGradeStats.ts` — several `computed`s bundled together
- `reference/src/views/lecturer/GradeEntryView.vue` — `watch` with `immediate` on a route param
