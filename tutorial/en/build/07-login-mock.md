# Chapter 07 — The sign-in that checks nothing yet

> **Time:** about 0.5–1 h
> **Concepts:** [Router](../concepts/07-router.md)

## Where you stand

Two routes, both open. Whoever opens the app lands straight in the subject list.

## What's new

A sign-in screen with two fields and a button. The button checks **nothing** — it sets a flag
and navigates on. That's the whole point of this chapter: the flow first, the logic later.

```mermaid
flowchart TD
  Router["router/index.ts<br/>+ /login"] --> Login["+ views/LoginView.vue"]
  Login --> Session["+ session.ts<br/>ref isAuthenticated"]
  Router --> List["views/lecturer/SubjectListView.vue"]
  classDef new stroke-width:3px
  class Login,Session new
```

## The path

1. **`src/session.ts`** — a single `ref`, deliberately outside any component:

   ```ts
   import { ref } from 'vue'

   /**
    * Module state: exists exactly ONCE for the whole app, because the `ref`
    * sits outside a function. A stand-in until chapter 08.
    */
   export const isAuthenticated = ref(false)
   ```

   That a module-level `ref` behaves differently from one inside a function isn't an
   incidental detail — you'll need the same distinction again in
   [chapter 18](18-academy-themes.md).

2. **`src/views/LoginView.vue`** with a real `<form>`, two `<input>`s, and a submit button.
   The script and the bare structure — the full file with classes is in the listing:

   ```vue
   <script setup lang="ts">
   import { ref } from 'vue'
   import { useRouter } from 'vue-router'
   import { isAuthenticated } from '@/session'

   const router = useRouter()
   const username = ref('')
   const password = ref('')

   function handleSubmit() {
     // Chapter 08 actually checks something here. For now: door's open.
     isAuthenticated.value = true
     router.push({ name: 'lecturer-subjects' })
   }
   </script>

   <template>
     <form @submit.prevent="handleSubmit">
       <label>Username <input v-model="username" autocomplete="username" /></label>
       <label>Password <input v-model="password" type="password" autocomplete="current-password" /></label>
       <button type="submit">Sign in</button>
     </form>
   </template>
   ```

3. **Add the `/login` route** and redirect `/` there instead of to the subject list.

4. **Put a sign-out button** next to the heading in `App.vue`, shown with
   `v-if="isAuthenticated"`: `isAuthenticated.value = false` and
   `router.push({ name: 'login' })`. Note that the import is the same `isAuthenticated` as in
   `LoginView` — one `ref`, two files.

5. **Click through the flow** until it feels right: sign in → list → subject → back → sign out
   → sign in. Only once that sits does [chapter 08](08-auth-store.md) add the actual check.

### Polish

A form that looks like a form:

- the card: `mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6` — `max-w-sm`
  keeps it narrow, `mx-auto` centers it
- `<label class="block text-sm font-medium">` around each input, the input itself
  `mt-1 block w-full rounded border border-slate-300 px-3 py-2`. The label *wraps* the
  input, so clicking the text focuses the field — no `for`/`id` needed.
- `space-y-4` on the `<form>`, `w-full` on the button

## What's still simplified

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Any input is accepted, even empty | the flow comes before the rule | [Chapter 08](08-auth-store.md) |
| `isAuthenticated` is a loose module `ref` | a store only pays off with more than one field | [Chapter 08](08-auth-store.md) |
| There's no role and no person | that needs the master data | [Chapter 08](08-auth-store.md) |
| Protected URLs are still directly reachable | guards get their own chapter | [Chapter 09](09-router-guards.md) |
| A reload signs you out | persistence comes later | [Chapter 12](12-localstorage-composable.md) |
| No error text on the form | there's no error case yet | [Chapter 08](08-auth-store.md) |

## Review

- [ ] `/` lands on `/login`
- [ ] The button leads into the subject list — even with empty fields
- [ ] The Enter key in the password field submits the form
- [ ] Signing out leads back to `/login`
- [ ] `/lecturer/subjects` is directly reachable without signing in (expected — that's
      [chapter 09](09-router-guards.md))

## Commit

The state runs — save it before you move on.

```bash
git add -A && git commit -m "feat: sign-in screen with no validation"
```

## Further reading

- [Concepts: Router](../concepts/07-router.md) — programmatic navigation, named routes
- [Concepts: Components](../concepts/05-components.md) — why a real `<form>` and not `@click`

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`steps/07-login-mock/`](../../../steps/07-login-mock/) — the complete project at this point.
Compare it with yours (run from the tutorial repository):

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/07-login-mock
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
  components/
    GradeBadge.vue
    StatTile.vue
  data/
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts
  router/
    index.ts  ✎ changed
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue  ★ new
  App.vue  ✎ changed
  main.ts
  session.ts  ★ new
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

<details><summary><code>src/router/index.ts</code> — changed</summary>

```ts
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
    },
    {
      path: '/',
      redirect: { name: 'login' },
    },
    {
      path: '/lecturer/subjects',
      name: 'lecturer-subjects',
      // `() => import(...)` loads the view on its first visit only - the build
      // turns it into a separate file (chapter 20 shows it).
      component: () => import('@/views/lecturer/SubjectListView.vue'),
    },
    {
      path: '/lecturer/subjects/:subjectId',
      name: 'lecturer-grade-entry',
      // `props: true` passes the route params in as props. The view never
      // calls useRoute() itself and stays testable in isolation.
      props: true,
      component: () => import('@/views/lecturer/GradeEntryView.vue'),
    },
  ],
})

export default router
```

</details>

<details><summary><code>src/views/LoginView.vue</code> — new</summary>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { isAuthenticated } from '@/session'

const router = useRouter()
const username = ref('')
const password = ref('')

function handleSubmit() {
  // Chapter 08 actually checks something here. For now: door's open.
  isAuthenticated.value = true
  router.push({ name: 'lecturer-subjects' })
}
</script>

<template>
  <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
    <h2 class="text-xl font-semibold">Sign in</h2>

    <!--
      A real <form> with @submit.prevent instead of a button with @click: only
      then does Enter in a field work, and password managers recognise it.
    -->
    <form class="mt-4 space-y-4" @submit.prevent="handleSubmit">
      <label class="block text-sm font-medium">
        Username
        <input
          v-model="username"
          autocomplete="username"
          class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
        />
      </label>
      <label class="block text-sm font-medium">
        Password
        <input
          v-model="password"
          type="password"
          autocomplete="current-password"
          class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
        />
      </label>
      <button
        type="submit"
        class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
      >
        Sign in
      </button>
    </form>
  </div>
</template>
```

</details>

<details><summary><code>src/App.vue</code> — changed</summary>

```vue
<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'
import { isAuthenticated } from '@/session'

const router = useRouter()

function signOut() {
  isAuthenticated.value = false
  router.push({ name: 'login' })
}
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
      <button
        v-if="isAuthenticated"
        type="button"
        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
        @click="signOut"
      >
        Sign out
      </button>
    </div>
    <!-- The router renders the view that matches the URL here. -->
    <RouterView />
  </main>
</template>
```

</details>

<details><summary><code>src/session.ts</code> — new</summary>

```ts
import { ref } from 'vue'

/**
 * Module state: exists exactly ONCE for the whole app, because the `ref`
 * sits outside a function. Every file that imports it sees the same value.
 * A stand-in until chapter 08.
 */
export const isAuthenticated = ref(false)
```

</details>

<!-- listing:end -->
