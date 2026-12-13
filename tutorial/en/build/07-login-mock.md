# Chapter 07 — The sign-in that checks nothing yet

> **Time:** about 0.5–1 h
> **Concepts:** [Router](../concepts/07-router.md)

## Where you stand

Your app has two routes, and both are open to everyone. Whoever visits it lands directly in the
subject list.

## What's new

You add a sign-in screen with two fields and a button. The button checks **nothing** yet; it merely
remembers that someone signed in and moves on to the list. This is intentional. By building the flow
first and the logic later, you can concentrate on how the screens connect before you have to think
about passwords.

```mermaid
flowchart TD
  Router["router/index.ts<br/>+ /login"] --> Login["+ views/LoginView.vue"]
  Login --> Session["+ session.ts<br/>ref isAuthenticated"]
  Router --> List["views/lecturer/SubjectListView.vue"]
  classDef new stroke-width:3px
  class Login,Session new
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 07` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 07 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Create `src/session.ts`.** The app needs to remember whether someone is signed in, and more than
   one component needs to know it. For now, a single `ref` outside any component does the job:

   **★ `src/session.ts`** — new file
   <!-- from: tutorial/steps/07-login-mock/src/session.ts -->
   ```ts
   import { ref } from 'vue'

   /**
    * Module state: exists exactly ONCE for the whole app, because the `ref`
    * sits outside a function. A stand-in until chapter 08.
    */
   export const isAuthenticated = ref(false)
   ```

   Because the `ref` is declared at the top level of a module and not inside a function, it exists
   exactly once, and every file that imports it sees the same value. This difference between a `ref`
   at module level and one inside a function is not an incidental detail. You will meet it again in
   [chapter 18](18-academy-themes.md).

2. **Create `src/views/LoginView.vue`** with a real `<form>`, two `<input>` fields and a submit
   button. Write the script first, then the template:

   **★ `src/views/LoginView.vue`** — new file
   <!-- from: tutorial/steps/07-login-mock/src/views/LoginView.vue -->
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

   Using a real `<form>` matters. The browser then submits it when the user presses Enter in a field,
   and password managers recognise it as a sign-in form. The `autocomplete` attributes tell them which
   field is which.

3. **Add the `/login` route,** and change the redirect for `/` so that it points there instead of to
   the subject list. A visitor now starts at the sign-in screen. In `src/router/index.ts`:

   **✎ `src/router/index.ts`** — changed
   <!-- from: tutorial/steps/07-login-mock/src/router/index.ts -->
   ```ts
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
   ```

4. **Add a sign-out button** next to the heading in `App.vue`, and show it only while someone is
   signed in with `v-if="isAuthenticated"`. When it is clicked, set `isAuthenticated.value = false`
   and call `router.push({ name: 'login' })`. Notice that this is the same `isAuthenticated` that
   `LoginView` imports. The two files share one value, which is the whole point of declaring it in a module of its own. `App.vue` now looks like this:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/07-login-mock/src/App.vue -->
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
   ```

5. **Click through the whole flow** until it feels right: sign in, look at the list, open a subject,
   go back, sign out and sign in again. Only when this works smoothly does
   [chapter 08](08-auth-store.md) add the actual check. If something about the flow bothers you, it is
   much easier to change it now than once there is logic attached to it.

   **Try it:** sign in, then reload the page. You are signed out again, because the `ref` lives only in
   the memory of the running page. Make a note of it: [chapter 12](12-localstorage-composable.md)
   deals with this.

### Polish

Small details make the screen look like a proper sign-in form. The card uses
`mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6`, where `max-w-sm` keeps it narrow
and `mx-auto` centres it. Each input is wrapped in `<label class="block text-sm font-medium">`, and
the input itself gets `mt-1 block w-full rounded border border-slate-300 px-3 py-2`. Because the label
*wraps* the input, clicking the text moves the cursor into the field, and you need no `for` and `id`
attributes. Finally, `space-y-4` spaces the parts of the `<form>`, and `w-full` makes the button span
the card.

## What's still simplified

At this point the sign-in is only a stage set. The table lists what is missing.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Any input is accepted, even an empty one. | We are building the flow before the rules. | [Chapter 08](08-auth-store.md) |
| `isAuthenticated` is a loose `ref` in a module. | A store only pays off once there is more than one value. | [Chapter 08](08-auth-store.md) |
| The app knows no role and no person. | That requires the master data. | [Chapter 08](08-auth-store.md) |
| Protected URLs can still be opened directly. | Route guards get a chapter of their own. | [Chapter 09](09-router-guards.md) |
| A reload signs you out. | Saving data comes later. | [Chapter 12](12-localstorage-composable.md) |
| The form shows no error message. | Nothing can fail yet. | [Chapter 08](08-auth-store.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] Visiting `/` takes you to `/login`.
- [ ] The button leads to the subject list, even when both fields are empty.
- [ ] Pressing Enter in the password field submits the form.
- [ ] Signing out brings you back to `/login`.
- [ ] You can still open `/lecturer/subjects` directly without signing in. This is expected, and
      [chapter 09](09-router-guards.md) changes it.

## Commit

The flow works from end to end, so save this state before you add real logic.

```bash
git add -A && git commit -m "feat: sign-in screen with no validation"
```

## Further reading

- [Concepts: Router](../concepts/07-router.md) explains how to navigate from code and why we use
  named routes.
- [Concepts: Components](../concepts/05-components.md) has more on forms and events.
- [How-to: Compare with a snapshot](../how-to/compare-with-a-snapshot.md), if your project behaves differently.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/07-login-mock/`](../../steps/07-login-mock/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 07
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/07-login-mock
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
    index.ts ................ ✎ changed
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue ...........     ★ new
  App.vue ................... ✎ changed
  main.ts
  session.ts ................     ★ new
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

<details open><summary><code>src/router/index.ts</code> — changed</summary>

```diff
 import { createRouter, createWebHistory } from 'vue-router'
 
 const router = createRouter({
   // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
   history: createWebHistory(import.meta.env.BASE_URL),
   routes: [
     {
+      path: '/login',
+      name: 'login',
+      component: () => import('@/views/LoginView.vue'),
+    },
+    {
       path: '/',
-      redirect: { name: 'lecturer-subjects' },
+      redirect: { name: 'login' },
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

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-import { RouterView } from 'vue-router'
+import { RouterView, useRouter } from 'vue-router'
+import { isAuthenticated } from '@/session'
+
+const router = useRouter()
+
+function signOut() {
+  isAuthenticated.value = false
+  router.push({ name: 'login' })
+}
 </script>
 
 <template>
   <main class="mx-auto max-w-3xl space-y-6 p-8">
-    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
+    <div class="flex items-center justify-between">
+      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
+      <button
+        v-if="isAuthenticated"
+        type="button"
+        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
+        @click="signOut"
+      >
+        Sign out
+      </button>
+    </div>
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
