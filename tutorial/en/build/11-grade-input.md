# Chapter 11 — An input you can't break

> **Time:** about 1.5–2 h
> **Concepts:** [Drafts and derived state](../concepts/10-drafts-and-derived-state.md)

## Where you stand

The draft works, and saving and discarding work too. However, a `9` typed into a field goes straight
into the draft, and if you leave the page with unsaved changes, they are lost without a word.

## What's new

You turn the input into its own component, `GradeInput`, which makes one clear promise: **invalid
input is shown to the user but never passed on.** You also add a button that fills the fields with
random grades, and a question that protects unsaved work.

```mermaid
flowchart TD
  Entry["GradeEntryView.vue<br/>+ fillRandom()<br/>+ route guards"] --> Input["+ components/GradeInput.vue"]
  Entry --> Random["+ composables/useRandomGrades.ts"]
  Input --> Lib["lib/grades.ts<br/>+ parseGrade()"]
  Nav["AppNav.vue"] --> Router["router/index.ts<br/>+ signOut()"]
  classDef new stroke-width:3px
  class Input,Random,Entry,Router new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 11` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 11 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Write `parseGrade` in `lib/grades.ts`.** The text from a field can mean three different things,
   and keeping them apart is the key to the whole component:

   **✎ `src/lib/grades.ts`** — changed
   <!-- from: tutorial/steps/11-grade-input/src/lib/grades.ts -->
   ```ts
   export function isGrade(value: unknown): value is Grade {
     return typeof value === 'number' && GRADES.includes(value as Grade)
   }

   /**
    * Parses form input into a grade.
    * Empty input -> `null` (= not assessed). Invalid input -> `undefined`.
    *
    * The distinction matters: "field cleared" is a valid action, "field contains
    * 7" is an error the UI has to report.
    */
   export function parseGrade(input: string): Grade | null | undefined {
     const trimmed = input.trim()
     if (trimmed === '') return null

     // Number('') would be 0 - that's why the empty check comes first.
     const value = Number(trimmed.replace(',', '.'))
     return isGrade(value) ? value : undefined
   }
   ```

   Clearing a field is a perfectly valid action, whereas a field containing 9 is a mistake that the
   interface has to report. Watch out for one JavaScript trap: `Number('')` is `0`, so you have to
   check for an empty string first.

2. **Create `components/GradeInput.vue`.** An `<input>` always produces text, while the rest of the app
   wants a `Grade | null`. The component therefore keeps its own `ref` for the text and translates in
   both directions:

   **★ `src/components/GradeInput.vue`** — new file
   <!-- from: tutorial/steps/11-grade-input/src/components/GradeInput.vue -->
   ```vue
   <script setup lang="ts">
   import { computed, ref, useId, watch } from 'vue'
   import { parseGrade } from '@/lib/grades'
   import type { Grade } from '@/types/domain'

   /**
    * An input field for exactly one grade.
    *
    * The crux: an <input> always produces a string, but the model wants
    * `Grade | null`. So the component keeps its own text `ref` and translates in
    * both directions. Invalid input is displayed, but NOT reported upward - the
    * model stays valid at every point in time.
    */
   const model = defineModel<Grade | null>({ required: true })

   defineProps<{
     label: string
   }>()

   const text = ref(model.value === null ? '' : String(model.value))
   const invalid = ref(false)

   // Changes from outside ("fill at random", switching subjects) have to reach
   // the text field. Without this watch the old text would stay put.
   watch(model, (value) => {
     const next = value === null ? '' : String(value)
     // Without this check: an endless back and forth between the two watchers.
     if (next !== text.value) {
       text.value = next
       invalid.value = false
     }
   })

   watch(text, (value) => {
     const parsed = parseGrade(value)

     // parseGrade distinguishes three cases:
     //   null      -> field cleared, that's allowed
     //   undefined -> nonsense typed, don't touch the model
     //   1..5      -> a valid grade
     if (parsed === undefined) {
       invalid.value = true
       return
     }

     invalid.value = false
     model.value = parsed
   })

   // An invalid entry never reaches the model, so it must not outlive the visit to
   // the field. Otherwise a "9" stays on screen while the old grade is what counts,
   // and nothing can reset it, because the model doesn't change.
   function restore() {
     if (invalid.value) text.value = String(model.value ?? '')
   }

   // Unique per instance - the component sits on the page ten times, and
   // duplicate IDs break the link for screen readers.
   const hintId = useId()
   const describedBy = computed(() => (invalid.value ? hintId : undefined))
   </script>

   <template>
     <div class="inline-flex flex-col items-end">
       <input
         v-model="text"
         type="text"
         inputmode="numeric"
         maxlength="1"
         :aria-label="label"
         :aria-invalid="invalid"
         :aria-describedby="describedBy"
         placeholder="–"
         class="h-9 w-14 rounded border text-center text-sm font-semibold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
         :class="invalid ? 'border-red-500' : 'border-slate-300'"
         @blur="restore"
       />
       <span v-if="invalid" :id="hintId" class="mt-1 text-xs text-red-600">only 1–5</span>
     </div>
   </template>
   ```

   `defineModel` declares the value that the parent binds with `v-model`. The first watcher handles
   changes that come from outside, such as random filling, and the second one handles typing. Because
   invalid text is never written to `model`, the value that the parent sees is valid at **every**
   moment. If you type a 9 over an existing grade, the message "only 1–5" appears at the field and the
   previous grade stays untouched.

   One case is left over. The rejected 9 is still standing in the field although it does not count, and
   nothing outside can overwrite it, because `model` has not changed. *Discard* would not even be
   enabled. The component therefore takes the text back as soon as the field is left. That is the function `restore`, which the `<input>` in the template above calls with `@blur="restore"`.

   **Try it:** type a `9` into a field and click somewhere else: the old grade comes back. Then remove
   `@blur="restore"` from the `<input>` and try again. The `9` stays in the field although it does
   not count. Put the attribute back afterwards.

   

3. **Add accessibility that costs you almost nothing.** Ten fields without a visible label each need an
   `aria-label` such as `Assessment for Ahsoka Tano`, or a screen reader would announce "text field"
   ten times in a row. The error message needs an ID of its own, which `useId()` generates. If all ten
   fields shared one fixed ID, they would all point to the same message.

4. **Use the component in `GradeEntryView`** in place of the plain input. Here you run into the option
   `noUncheckedIndexedAccess` from [TypeScript](../concepts/03-typescript.md): `draft[student.id]` has
   the type `Grade | null | undefined`, but `GradeInput` expects `Grade | null`. For this reason you
   write `v-model` out in its two halves:

   Open `src/views/lecturer/GradeEntryView.vue`. At the top of the script, import the component and what you need from `vue-router`:

   **✎ `src/views/lecturer/GradeEntryView.vue`** — changed
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```ts
   <script setup lang="ts">
   import { computed, ref, watch } from 'vue'
   import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
   import { students, subjects } from '@/data/seed'
   import { useGradesStore } from '@/stores/grades'
   import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
   import { GRADES, type Grade, type StudentId } from '@/types/domain'
   import { useRandomGrades } from '@/composables/useRandomGrades'
   import GradeInput from '@/components/GradeInput.vue'
   import StatTile from '@/components/StatTile.vue'
   ```

   In the template of `GradeEntryView.vue`, the plain input in the row of each student becomes the component:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```vue
           <GradeInput
             :model-value="draft[student.id] ?? null"
             :label="`Assessment for ${student.firstName} ${student.lastName}`"
             @update:model-value="(value) => (draft[student.id] = value)"
           />
   ```

   This shows what `v-model` on a component really is: a prop called `modelValue` and an event called
   `update:modelValue`. Writing the two halves yourself lets you normalise the value on the way in.

5. **Create `composables/useRandomGrades.ts`.** Rather than picking every grade with equal probability,
   it uses a weighted distribution, because a real exam rarely produces as many fives as threes. The
   method works like a wheel of fortune: take a random number between 0 and 1 and subtract the weights
   from it, one grade after the other, until it reaches zero. Each grade is then chosen with exactly the
   probability of its weight. Write the file like this:

   **★ `src/composables/useRandomGrades.ts`** — new file
   <!-- from: tutorial/steps/11-grade-input/src/composables/useRandomGrades.ts -->
   ```ts
   import { GRADES, type Grade, type StudentId } from '@/types/domain'

   /**
    * A weighted distribution instead of a uniform one: a real exam rarely
    * produces as many ones as fives. With `Math.random() * 5` the comparison
    * chart would look like a bar chart that says nothing.
    */
   const WEIGHTS: Record<Grade, number> = {
     1: 0.15,
     2: 0.3,
     3: 0.3,
     4: 0.17,
     5: 0.08,
   }

   /**
    * Draws a grade according to WEIGHTS.
    *
    * The method ("roulette wheel"): take a random number in [0,1) and subtract
    * the weights from it until it drops to zero or below - so each grade's
    * chance of being hit is exactly its weight.
    */
   export function randomGrade(): Grade {
     let threshold = Math.random()

     for (const grade of GRADES) {
       threshold -= WEIGHTS[grade]
       if (threshold <= 0) return grade
     }
     // Only reachable if the weights add up to less than 1 (rounding).
     return 3
   }

   export function useRandomGrades() {
     /** Creates a random grade for every student ID passed in. */
     function randomGradesFor(studentIds: readonly StudentId[]): Record<StudentId, Grade> {
       return Object.fromEntries(studentIds.map((id) => [id, randomGrade()]))
     }

     return { randomGrade, randomGradesFor }
   }
   ```

   In the script of `GradeEntryView.vue`, fetch the function below `gradesStore`:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```ts
   // Comes from the route (`props: true` in the router).
   const props = defineProps<{ subjectId: string }>()

   const gradesStore = useGradesStore()
   const { randomGradesFor } = useRandomGrades()
   ```

   and use it like this:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```ts
     students.some(
       (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
     ),
   )

   function fillRandom() {
     // One new object instead of ten single assignments: one assignment, one
     // render. And it fills the draft, not the store - you see the result first.
     draft.value = randomGradesFor(students.map((student) => student.id))
   }
   ```

   Notice that the function assigns **one new object** instead of ten single values, so Vue only has to
   update the page once. It also writes into the *draft* and not into the store: the generator fills the
   fields, and you look at the result before you confirm it.

   In the template of `GradeEntryView.vue`, add a button labelled *Fill at random* next to the other three:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```vue
         <StatTile label="Assessed" :value="`${gradedCount(draftGrades)} / ${students.length}`" />
         <StatTile label="Average" :value="formatAverage(average(draftGrades))" />
       </div>

       <div class="flex flex-wrap items-center gap-2">
         <button
           type="button"
           class="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
           @click="fillRandom"
         >
           Fill at random
         </button>
         <button
           type="button"
           class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
           @click="clearAll"
         >
           Clear
         </button>
         <button
   ```

6. **Ask before unsaved changes get lost.** A guard that you register inside a component belongs to it
   and disappears together with it. You need two of them, because the draft can get lost in two ways:

   Write both guards at the end of the script of `GradeEntryView.vue`:

   **✎ `src/views/lecturer/GradeEntryView.vue`**
   <!-- from: tutorial/steps/11-grade-input/src/views/lecturer/GradeEntryView.vue -->
   ```ts
   function clearAll() {
     draft.value = Object.fromEntries(students.map((student) => [student.id, null]))
   }

   function save() {
     gradesStore.saveSubject(props.subjectId, draft.value)
     savedAt.value = new Date()
   }

   /**
    * Protection against losing data by accident. These guards are attached to
    * *this component* - they disappear along with it. Two of them, because the
    * draft can get lost in two ways: leaving the view, or staying in it while the
    * URL switches to another subject (the browser history can do that).
    */
   function confirmDiscard() {
     if (!isDirty.value) return true
     return window.confirm('There are unsaved assessments. Leave the page anyway?')
   }

   onBeforeRouteLeave(confirmDiscard)
   onBeforeRouteUpdate(confirmDiscard)
   ```

   `onBeforeRouteLeave` runs when you navigate to another view. If only the subject in the address
   changes, for instance through the browser history, Vue keeps the same component, so nothing is
   "left". That case belongs to `onBeforeRouteUpdate`.

7. **Make signing out ask as well.** So far `AppNav` signs you out first and navigates afterwards. Your
   guard then runs when nobody is signed in any more: if you answer "no", you stay on a page you are no
   longer allowed to see. Once the view depends on the signed-in person, in
   [chapter 15](15-four-academies.md), it would not even notice the unsaved changes. The order has to
   be the other way round: leave first, sign out second. Add this to `router/index.ts`:

   **✎ `src/router/index.ts`** — changed
   <!-- from: tutorial/steps/11-grade-input/src/router/index.ts -->
   ```ts
     // There are no trainee views yet - chapter 13 adds them.
     return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'not-found' }
   }

   /** True while `signOut()` is navigating; the guard below reads it. */
   let signingOut = false

   …
     // The store may only be fetched *inside* the guard - when this module is
     // imported, the Pinia instance doesn't exist yet.
     const auth = useAuthStore()

     // Signing out. A view's own leave guard has run before this one, with the
     // user still signed in, and has agreed. Only now does the session end.
     if (signingOut && to.name === 'login') {
       auth.logout()
       return true
     }

   …
       return homeRouteFor(role)
     }

     return true
   })

   /**
    * Leaves the page first and signs out second. The other way round, a view with
    * unsaved work would be asked about it when its user is already gone.
    */
   async function signOut() {
     signingOut = true
     try {
       await router.push({ name: 'login' })
     } finally {
       signingOut = false
     }
   }

   export default router
   export { homeRouteFor, signOut }
   ```

   This works because a component's leave guard runs *before* the global `beforeEach`. At the time of
   the question you are still signed in, and "no" cancels the whole navigation. Only if the navigation
   gets past it does the global guard end the session. Without this special case, the guard would send a
   signed-in person from `login` straight back to their start page. In `AppNav`, the button now calls
   `signOut`, and `handleLogout` and `useRouter` are no longer needed:

   **✎ `src/components/AppNav.vue`** — changed
   <!-- from: tutorial/steps/11-grade-input/src/components/AppNav.vue -->
   ```vue
   <script setup lang="ts">
   import { storeToRefs } from 'pinia'
   import { RouterLink } from 'vue-router'
   import { signOut } from '@/router'
   import { useAuthStore } from '@/stores/auth'

   const auth = useAuthStore()

   // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
   // the value once, and the navigation would never update.
   const { currentUser } = storeToRefs(auth)
   </script>
   …
           <span class="text-sm text-slate-500">Hello {{ currentUser.firstName }}</span>
           <button
             type="button"
             class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
             @click="signOut"
   ```

### Polish

The focus ring of the input uses `focus:ring-2 focus:ring-sky-500 focus:outline-none`, which gives a
clearly visible ring in place of the browser's default. Never remove the outline without putting
something visible in its place, because people who use the keyboard find their way by it. The error
state changes the border through `:class`, just like the password field in chapter 08. *Fill at random*
is a *secondary* button, styled with `border border-slate-300 bg-white` instead of the dark fill. Each
area should have one primary action, here *Save*, and everything else should be quieter.

## What's still simplified

The input is now reliable. A few points remain.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| The component brings its own markup and styling. | A base input component does not exist yet. | [Chapter 16](16-base-components.md) |
| The question is a plain `window.confirm`. | It stays this way, even in the finished app. | — |
| No test protects the component's promise. | Tests get their own chapter. | [Chapter 19](19-tests-vitest.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] *Fill at random* on an empty subject fills all **ten** fields, and the hint about unsaved changes
      appears.
- [ ] The store is still unchanged at that point.
- [ ] Select an existing grade and type a `9` over it. A message appears at the field, and the
      **previous value is kept**.
- [ ] Clearing a field saves it as "not assessed", without an error message.
- [ ] Switching to another subject replaces all the fields, and none keeps an old value.
- [ ] Type a `9` into a field and click somewhere else. The field shows its previous content again.
- [ ] Leaving the page with unsaved changes asks for confirmation.
- [ ] *Sign out* with unsaved changes asks too. If you answer "no", you are still signed in and your
      entries are still there.
- [ ] Open one subject, then another through the overview, and change a grade there. Run
      `history.go(-2)` in the browser console. You are asked before the first subject appears.
- [ ] A screen reader, or the accessibility view of the DevTools, reads the name of every field.
- [ ] `parseGrade('')`, `parseGrade('7')` and `parseGrade('3')` return three different things.

## Commit

Input can no longer corrupt the data, so save this state.

```bash
git add -A && git commit -m "feat: GradeInput with validation and random fill"
```

## Further reading

- [Concepts: Drafts and derived state](../concepts/10-drafts-and-derived-state.md) explains how `GradeInput`
  translates between text and grade.
- `reference/src/components/GradeInput.vue` shows the finished component.
- `reference/src/composables/useRandomGrades.ts` shows the weighted draw.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/11-grade-input/`](../../steps/11-grade-input/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 11
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/11-grade-input
```

**6 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue .............. ✎ changed
    GradeBadge.vue
    GradeInput.vue ..........     ★ new
    StatTile.vue
  composables/
    useRandomGrades.ts ......     ★ new
  data/
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts ............... ✎ changed
    strings.ts
  router/
    index.ts ................ ✎ changed
  stores/
    auth.ts
    grades.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue .... ✎ changed
      SubjectListView.vue
    LoginView.vue
    NotFoundView.vue
  App.vue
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

<details open><summary><code>src/components/AppNav.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { storeToRefs } from 'pinia'
-import { RouterLink, useRouter } from 'vue-router'
+import { RouterLink } from 'vue-router'
+import { signOut } from '@/router'
 import { useAuthStore } from '@/stores/auth'
 
 const auth = useAuthStore()
-const router = useRouter()
 
 // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
 // the value once, and the navigation would never update.
 const { currentUser } = storeToRefs(auth)
-
-function handleLogout() {
-  auth.logout()
-  router.push({ name: 'login' })
-}
 </script>
 
 <template>
   <header class="border-b border-slate-200 bg-white">
     <div class="mx-auto flex max-w-3xl items-center gap-6 px-8 py-3">
       <RouterLink :to="{ name: 'home' }" class="font-semibold text-slate-800">
         Galactic Gradebook
       </RouterLink>
 
       <div v-if="currentUser" class="ml-auto flex items-center gap-3">
         <span class="text-sm text-slate-500">Hello {{ currentUser.firstName }}</span>
         <button
           type="button"
           class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
-          @click="handleLogout"
+          @click="signOut"
         >
           Sign out
         </button>
       </div>
     </div>
   </header>
 </template>
```

</details>

<details><summary><code>src/components/GradeInput.vue</code> — new</summary>

```vue
<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { parseGrade } from '@/lib/grades'
import type { Grade } from '@/types/domain'

/**
 * An input field for exactly one grade.
 *
 * The crux: an <input> always produces a string, but the model wants
 * `Grade | null`. So the component keeps its own text `ref` and translates in
 * both directions. Invalid input is displayed, but NOT reported upward - the
 * model stays valid at every point in time.
 */
const model = defineModel<Grade | null>({ required: true })

defineProps<{
  label: string
}>()

const text = ref(model.value === null ? '' : String(model.value))
const invalid = ref(false)

// Changes from outside ("fill at random", switching subjects) have to reach
// the text field. Without this watch the old text would stay put.
watch(model, (value) => {
  const next = value === null ? '' : String(value)
  // Without this check: an endless back and forth between the two watchers.
  if (next !== text.value) {
    text.value = next
    invalid.value = false
  }
})

watch(text, (value) => {
  const parsed = parseGrade(value)

  // parseGrade distinguishes three cases:
  //   null      -> field cleared, that's allowed
  //   undefined -> nonsense typed, don't touch the model
  //   1..5      -> a valid grade
  if (parsed === undefined) {
    invalid.value = true
    return
  }

  invalid.value = false
  model.value = parsed
})

// An invalid entry never reaches the model, so it must not outlive the visit to
// the field. Otherwise a "9" stays on screen while the old grade is what counts,
// and nothing can reset it, because the model doesn't change.
function restore() {
  if (invalid.value) text.value = String(model.value ?? '')
}

// Unique per instance - the component sits on the page ten times, and
// duplicate IDs break the link for screen readers.
const hintId = useId()
const describedBy = computed(() => (invalid.value ? hintId : undefined))
</script>

<template>
  <div class="inline-flex flex-col items-end">
    <input
      v-model="text"
      type="text"
      inputmode="numeric"
      maxlength="1"
      :aria-label="label"
      :aria-invalid="invalid"
      :aria-describedby="describedBy"
      placeholder="–"
      class="h-9 w-14 rounded border text-center text-sm font-semibold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
      :class="invalid ? 'border-red-500' : 'border-slate-300'"
      @blur="restore"
    />
    <span v-if="invalid" :id="hintId" class="mt-1 text-xs text-red-600">only 1–5</span>
  </div>
</template>
```

</details>

<details><summary><code>src/composables/useRandomGrades.ts</code> — new</summary>

```ts
import { GRADES, type Grade, type StudentId } from '@/types/domain'

/**
 * A weighted distribution instead of a uniform one: a real exam rarely
 * produces as many ones as fives. With `Math.random() * 5` the comparison
 * chart would look like a bar chart that says nothing.
 */
const WEIGHTS: Record<Grade, number> = {
  1: 0.15,
  2: 0.3,
  3: 0.3,
  4: 0.17,
  5: 0.08,
}

/**
 * Draws a grade according to WEIGHTS.
 *
 * The method ("roulette wheel"): take a random number in [0,1) and subtract
 * the weights from it until it drops to zero or below - so each grade's
 * chance of being hit is exactly its weight.
 */
export function randomGrade(): Grade {
  let threshold = Math.random()

  for (const grade of GRADES) {
    threshold -= WEIGHTS[grade]
    if (threshold <= 0) return grade
  }
  // Only reachable if the weights add up to less than 1 (rounding).
  return 3
}

export function useRandomGrades() {
  /** Creates a random grade for every student ID passed in. */
  function randomGradesFor(studentIds: readonly StudentId[]): Record<StudentId, Grade> {
    return Object.fromEntries(studentIds.map((id) => [id, randomGrade()]))
  }

  return { randomGrade, randomGradesFor }
}
```

</details>

<details open><summary><code>src/lib/grades.ts</code> — changed</summary>

```diff
 import { GRADES, type Grade } from '@/types/domain'
 
 /** Distribution: how often each grade occurs. */
 export type GradeDistribution = Record<Grade, number>
 
 /**
  * Type guard from `unknown` to `Grade`.
  *
  * After `if (isGrade(x))`, TypeScript treats `x` as a `Grade` - the only clean
  * way to get from runtime data (form input, localStorage, an HTTP response)
  * into a narrow type.
  */
 export function isGrade(value: unknown): value is Grade {
   return typeof value === 'number' && GRADES.includes(value as Grade)
 }
 
+/**
+ * Parses form input into a grade.
+ * Empty input -> `null` (= not assessed). Invalid input -> `undefined`.
+ *
+ * The distinction matters: "field cleared" is a valid action, "field contains
+ * 7" is an error the UI has to report.
+ */
+export function parseGrade(input: string): Grade | null | undefined {
+  const trimmed = input.trim()
+  if (trimmed === '') return null
+
+  // Number('') would be 0 - that's why the empty check comes first.
+  const value = Number(trimmed.replace(',', '.'))
+  return isGrade(value) ? value : undefined
+}
+
 /** Display of a possibly missing grade. */
 export function formatGrade(grade: Grade | null): string {
   return grade === null ? '–' : String(grade)
 }
 
 /** German grade notation with one decimal place: 2.3333 -> "2,3". */
 export function formatAverage(value: number | null): string {
   return value === null ? '–' : value.toFixed(1).replace('.', ',')
 }
 
 /**
  * Average across all *assigned* grades. `null` entries don't count (they are
  * not 0, they simply don't exist).
  * Returns `null` when there is nothing to average - never NaN to the outside.
  */
 export function average(grades: readonly (Grade | null)[]): number | null {
   const given = grades.filter((grade): grade is Grade => grade !== null)
   if (given.length === 0) return null
 
   const sum = given.reduce((total, grade) => total + grade, 0)
   return sum / given.length
 }
 
 /** Counts per grade. Grades with no occurrence are in there with 0, not missing. */
 export function distribution(grades: readonly (Grade | null)[]): GradeDistribution {
   const result = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } satisfies GradeDistribution
 
   for (const grade of grades) {
     if (grade !== null) result[grade] += 1
   }
   return result
 }
 
 /** Number of grades actually assigned. */
 export function gradedCount(grades: readonly (Grade | null)[]): number {
   return grades.reduce<number>((count, grade) => (grade === null ? count : count + 1), 0)
 }
```

</details>

<details open><summary><code>src/router/index.ts</code> — changed</summary>

```diff
 import { createRouter, createWebHistory } from 'vue-router'
 import { useAuthStore } from '@/stores/auth'
 import type { Role } from '@/types/domain'
 
 /**
  * Declaration merging: TypeScript lets you extend an interface from a foreign
  * module. That makes `meta` type-safe - `meta: { rolle: 'x' }` is now a compile
  * error instead of a silent bug.
  */
 declare module 'vue-router' {
   interface RouteMeta {
     /** Reachable without signing in. */
     public?: boolean
     /** Only reachable for this role. */
     role?: Role
   }
 }
 
 const router = createRouter({
   // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
   history: createWebHistory(import.meta.env.BASE_URL),
   routes: [
     {
       path: '/login',
       name: 'login',
       component: () => import('@/views/LoginView.vue'),
       meta: { public: true },
     },
     {
       // Catch-all entry: the guard below forwards depending on the role.
       path: '/',
       name: 'home',
       redirect: { name: 'login' },
     },
     {
       path: '/lecturer/subjects',
       name: 'lecturer-subjects',
       // `() => import(...)` loads the view on its first visit only - the build
       // turns it into a separate file (chapter 20 shows it).
       component: () => import('@/views/lecturer/SubjectListView.vue'),
       meta: { role: 'lecturer' },
     },
     {
       path: '/lecturer/subjects/:subjectId',
       name: 'lecturer-grade-entry',
       // `props: true` passes the route params in as props. The view never
       // calls useRoute() itself and stays testable in isolation.
       props: true,
       component: () => import('@/views/lecturer/GradeEntryView.vue'),
       meta: { role: 'lecturer' },
     },
     {
       path: '/:pathMatch(.*)*',
       name: 'not-found',
       component: () => import('@/views/NotFoundView.vue'),
       meta: { public: true },
     },
   ],
 })
 
 /** Where a role lands after signing in. */
 function homeRouteFor(role: Role) {
   // There are no trainee views yet - chapter 13 adds them.
   return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'not-found' }
 }
 
+/** True while `signOut()` is navigating; the guard below reads it. */
+let signingOut = false
+
 /**
  * One global guard instead of `beforeEnter` per route: the rule ("signed in,
  * with the right role") applies to everything. Repeat it per route, and the
  * new route you forget stays unprotected.
  *
  * Return value: `true`/nothing = let through, a route object = redirect.
  */
 router.beforeEach((to) => {
   // The store may only be fetched *inside* the guard - when this module is
   // imported, the Pinia instance doesn't exist yet.
   const auth = useAuthStore()
 
+  // Signing out. A view's own leave guard has run before this one, with the
+  // user still signed in, and has agreed. Only now does the session end.
+  if (signingOut && to.name === 'login') {
+    auth.logout()
+    return true
+  }
+
   if (!auth.isAuthenticated) {
     if (to.meta.public) return true
     // Remember the destination, so sign-in can continue straight there.
     return { name: 'login', query: { redirect: to.fullPath } }
   }
 
   const role = auth.role!
 
   // Signed in, but on login or the catch-all entry -> to your own home route.
   if (to.name === 'login' || to.name === 'home') {
     return homeRouteFor(role)
   }
 
   // Wrong role -> back to your own home route instead of an error page.
   if (to.meta.role !== undefined && to.meta.role !== role) {
     return homeRouteFor(role)
   }
 
   return true
 })
 
+/**
+ * Leaves the page first and signs out second. The other way round, a view with
+ * unsaved work would be asked about it when its user is already gone.
+ */
+async function signOut() {
+  signingOut = true
+  try {
+    await router.push({ name: 'login' })
+  } finally {
+    signingOut = false
+  }
+}
+
 export default router
-export { homeRouteFor }
+export { homeRouteFor, signOut }
```

</details>

<details open><summary><code>src/views/lecturer/GradeEntryView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed, ref, watch } from 'vue'
-import { RouterLink } from 'vue-router'
+import { RouterLink, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
 import { students, subjects } from '@/data/seed'
 import { useGradesStore } from '@/stores/grades'
 import { average, distribution, formatAverage, gradedCount } from '@/lib/grades'
 import { GRADES, type Grade, type StudentId } from '@/types/domain'
+import { useRandomGrades } from '@/composables/useRandomGrades'
+import GradeInput from '@/components/GradeInput.vue'
 import StatTile from '@/components/StatTile.vue'
 
 // Comes from the route (`props: true` in the router).
 const props = defineProps<{ subjectId: string }>()
 
 const gradesStore = useGradesStore()
+const { randomGradesFor } = useRandomGrades()
 
 /**
  * The ID comes from the URL and is freely chosen - /lecturer/subjects/f99
  * must not crash the view. `undefined` means: no such subject.
  */
 const subject = computed(() => subjects.find((entry) => entry.id === props.subjectId))
 
 /**
  * The draft is a LOCAL copy, not store state. Typing changes only the draft;
  * "Save" writes it into the store in one go.
  */
 const draft = ref<Record<StudentId, Grade | null>>({})
 const savedAt = ref<Date | null>(null)
 
 function loadDraft() {
   draft.value = gradesStore.gradeMapForSubject(props.subjectId)
   savedAt.value = null
 }
 
 // `immediate: true` runs the watcher once right away - so the draft is filled
 // on the first render. Without the watcher, switching from f02 to f03 would
 // keep the old draft: the route changes, but Vue reuses the component.
 watch(() => props.subjectId, loadDraft, { immediate: true })
 
 /** Grades in roster order - the input for the metrics. */
 const draftGrades = computed(() => students.map((student) => draft.value[student.id] ?? null))
 
 /** Does the draft differ from the saved state? Derived, never maintained. */
 const isDirty = computed(() =>
   students.some(
     (student) => draft.value[student.id] !== gradesStore.gradeOf(props.subjectId, student.id),
   ),
 )
 
+function fillRandom() {
+  // One new object instead of ten single assignments: one assignment, one
+  // render. And it fills the draft, not the store - you see the result first.
+  draft.value = randomGradesFor(students.map((student) => student.id))
+}
+
 function clearAll() {
   draft.value = Object.fromEntries(students.map((student) => [student.id, null]))
 }
 
 function save() {
   gradesStore.saveSubject(props.subjectId, draft.value)
   savedAt.value = new Date()
 }
+
+/**
+ * Protection against losing data by accident. These guards are attached to
+ * *this component* - they disappear along with it. Two of them, because the
+ * draft can get lost in two ways: leaving the view, or staying in it while the
+ * URL switches to another subject (the browser history can do that).
+ */
+function confirmDiscard() {
+  if (!isDirty.value) return true
+  return window.confirm('There are unsaved assessments. Leave the page anyway?')
+}
+
+onBeforeRouteLeave(confirmDiscard)
+onBeforeRouteUpdate(confirmDiscard)
 </script>
 
 <template>
   <div v-if="subject === undefined" class="rounded-lg border border-slate-200 bg-white p-8">
     <p class="font-medium">Subject not found</p>
     <p class="mt-1 text-sm text-slate-500">There is nothing here with the ID «{{ subjectId }}».</p>
     <RouterLink
       :to="{ name: 'lecturer-subjects' }"
       class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
     >
       Back to the overview
     </RouterLink>
   </div>
 
   <div v-else class="space-y-6">
     <div>
       <RouterLink
         :to="{ name: 'lecturer-subjects' }"
         class="text-sm text-slate-500 hover:underline"
       >
         ← All subjects
       </RouterLink>
       <h2 class="mt-1 text-2xl font-semibold">{{ subject.name }}</h2>
       <p class="text-sm text-slate-500">
         {{ subject.shortName }} · semester {{ subject.semester }} · {{ subject.ects }} ECTS
       </p>
     </div>
 
     <div class="grid gap-4 sm:grid-cols-2">
       <StatTile label="Assessed" :value="`${gradedCount(draftGrades)} / ${students.length}`" />
       <StatTile label="Average" :value="formatAverage(average(draftGrades))" />
     </div>
 
     <div class="flex flex-wrap items-center gap-2">
       <button
         type="button"
+        class="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
+        @click="fillRandom"
+      >
+        Fill at random
+      </button>
+      <button
+        type="button"
         class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
         @click="clearAll"
       >
         Clear
       </button>
       <button
         type="button"
         class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200 disabled:opacity-50"
         :disabled="!isDirty"
         @click="loadDraft"
       >
         Discard
       </button>
       <button
         type="button"
         class="rounded bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
         :disabled="!isDirty"
         @click="save"
       >
         Save
       </button>
     </div>
 
     <p v-if="isDirty" class="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
       Unsaved changes.
     </p>
     <p v-else-if="savedAt" class="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
       Saved at {{ savedAt.toLocaleTimeString() }}.
     </p>
 
     <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
       <li
         v-for="student in students"
         :key="student.id"
         class="flex items-center justify-between px-4 py-2"
       >
         <span>
           {{ student.lastName }}, {{ student.firstName }}
           <span class="ml-2 text-xs text-slate-400 tabular-nums">
             {{ student.matriculationNumber }}
           </span>
         </span>
         <!--
-          Bare for now: a 9 gets straight into the draft (saveSubject filters
-          it out again). Chapter 11 replaces this with GradeInput.
+          `v-model` written out in its two halves. The reason is the type:
+          draft[id] may be `undefined` according to TypeScript
+          (noUncheckedIndexedAccess), but GradeInput wants `Grade | null`. With
+          the two halves the value can be normalised on the way in. v-model is
+          exactly this shorthand.
         -->
-        <input
-          v-model.number="draft[student.id]"
-          type="number"
-          min="1"
-          max="5"
-          :aria-label="`Assessment for ${student.firstName} ${student.lastName}`"
-          class="w-16 rounded border border-slate-300 px-2 py-1 text-center tabular-nums"
+        <GradeInput
+          :model-value="draft[student.id] ?? null"
+          :label="`Assessment for ${student.firstName} ${student.lastName}`"
+          @update:model-value="(value) => (draft[student.id] = value)"
         />
       </li>
     </ul>
 
     <p class="flex gap-4 text-sm text-slate-500 tabular-nums">
       <span v-for="grade in GRADES" :key="grade">
         {{ grade }}: {{ distribution(draftGrades)[grade] }}×
       </span>
     </p>
   </div>
 </template>
```

</details>

<!-- listing:end -->
