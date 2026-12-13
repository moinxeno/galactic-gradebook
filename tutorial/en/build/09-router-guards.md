# Chapter 09 — Guarding routes

> **Time:** about 1–1.5 h
> **Concepts:** [Router](../concepts/07-router.md), [Pinia](../concepts/08-pinia.md)

## Where you stand

The sign-in checks against the master data, and the `auth` store knows the person and their role. Yet
anyone can still open `/lecturer/subjects` without signing in, simply by typing the address.

## What's new

You protect the routes with a *guard*, a function that runs before every navigation and decides
whether it may happen. You also give routes a required role, add a page for unknown addresses and move
the sign-out button into a navigation bar.

```mermaid
flowchart TD
  Router["router/index.ts<br/>+ beforeEach<br/>+ meta.public / meta.role"] --> Auth["stores/auth.ts"]
  Router --> NotFound["+ views/NotFoundView.vue"]
  App["App.vue"] --> Nav["+ components/AppNav.vue"]
  Nav --> Auth
  classDef new stroke-width:3px
  class Router,NotFound,Nav new
```

**What the guard decides:**

```mermaid
flowchart TD
  Start["Navigation to 'to'"] --> Auth{"signed in?"}
  Auth -->|no| Public{"to.meta.public?"}
  Public -->|yes| Through["let through"]
  Public -->|no| Redirect["/login?redirect=to.fullPath"]
  Auth -->|yes| Login{"to is login or home?"}
  Login -->|yes| Home["own home route"]
  Login -->|no| Role{"to.meta.role matches?"}
  Role -->|no| Home
  Role -->|yes| Through
```

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 09` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 09 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Make `meta` type-safe.** Routes can carry extra information in a `meta` field, and we will use it
   to describe who may visit them. By default, TypeScript accepts anything there. You can extend the
   library's interface so that a typo such as `meta: { rolle: 'x' }` becomes a compile error instead
   of a silent bug:

   Open `src/router/index.ts` and change the start of the file:

   **✎ `src/router/index.ts`** — changed
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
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
   ```

2. **Set `meta` on the routes.** `/login` gets `public: true`, and the instructor's routes get `role: 'lecturer'`. The `/` route now redirects to `login`. The complete list of routes looks like this; the last route is step 7:

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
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
   ```

3. **Write one global `beforeEach` guard** instead of attaching a check to each route. The rule applies
   to everything, and if you repeated it for every route, the one you forgot would stay unprotected.

   Below the router, write the guard:

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
     // There are no trainee views yet - chapter 13 adds them.
     return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'not-found' }
   }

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
   ```

   The guard answers by returning a value. Returning `true` or nothing lets the navigation continue,
   and returning a route object redirects the user somewhere else.

4. **Add a function `homeRouteFor(role)`** and export it. It answers, in exactly one place, where a
   person of a given role should land after signing in. Both the guard and `LoginView` need that
   answer. There are no views for trainees yet, so for now they land on the page for unknown
   addresses. [Chapter 13](13-trainee-dashboard.md) fixes this. Put the function above the guard, and the exports at the very end of the file:

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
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
   ```

   **✎ `src/router/index.ts`**
   <!-- from: tutorial/steps/09-router-guards/src/router/index.ts -->
   ```ts
       return homeRouteFor(role)
     }

     return true
   })

   export default router
   export { homeRouteFor }
   ```

5. **Respect the `redirect` parameter.** After a successful sign-in, `LoginView` should take the
   person to the page they originally wanted. Be careful here: `redirect` is part of the URL, so anyone
   can set it to anything, for instance in a link they send to someone else. Accept only paths within
   your own app:

   Change `src/views/LoginView.vue`:

   **✎ `src/views/LoginView.vue`** — changed
   <!-- from: tutorial/steps/09-router-guards/src/views/LoginView.vue -->
   ```ts
   <script setup lang="ts">
   import { ref } from 'vue'
   import { useRoute, useRouter } from 'vue-router'
   import { storeToRefs } from 'pinia'
   import { accessEntries } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'
   import { homeRouteFor } from '@/router'

   const auth = useAuthStore()
   const router = useRouter()
   const route = useRoute()
   …
     if (!auth.login(username.value, password.value)) {
       password.value = ''
       return
     }

     // `redirect` comes from the guard when someone opened a protected URL
     // directly. It's a query parameter and therefore controlled from outside, so
     // accept only a path within this app. `router.push` never leaves the site,
     // but `window.location` would - and `//example.com` also starts with "/".
     const redirect = route.query.redirect
     if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
       router.push(redirect)
       return
     }

     router.push(homeRouteFor(auth.role!))
   }
   ```

   `router.push` treats what it receives as a path inside your app, so it never leaves your site.
   Without the check, a foreign address would merely end up on your 404 page. The check is still worth
   its two lines. It sends the person to a sensible page, and it protects you on the day somebody
   replaces `router.push` with `window.location.assign`. That *does* follow a foreign address, and your
   sign-in page could then be used to send people to another website (known as an *open redirect*).
   The second condition is there because `//example.com` also starts with `/`, and a browser reads it
   as *protocol-relative*, meaning "the same protocol, but a different host".

   **Try it:** sign out, then type `/lecturer/subjects/f01` into the address bar. Look at the URL you
   land on, and sign in as `yoda`. You end up on subject `f01`, not on the list.

6. **Send a user with the wrong role to their own start page,** not to an error page. A trainee who
   ends up on an instructor's address has simply made a mistake, and an error message would not help
   them.

7. **Add a route for unknown addresses** with `path: '/:pathMatch(.*)*'` and
   `meta: { public: true }`, so that a mistyped address shows a helpful page rather than an empty one. The route itself is in the list of step 2. Create the view `src/views/NotFoundView.vue`:

   **★ `src/views/NotFoundView.vue`** — new file
   <!-- from: tutorial/steps/09-router-guards/src/views/NotFoundView.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterLink } from 'vue-router'
   </script>

   <template>
     <div class="rounded-lg border border-slate-200 bg-white p-8 text-center">
       <p class="font-medium">Page not found</p>
       <p class="mt-1 text-sm text-slate-500">There is nothing at this address.</p>
       <RouterLink
         :to="{ name: 'home' }"
         class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
       >
         Go to start
       </RouterLink>
     </div>
   </template>
   ```

8. **Create `components/AppNav.vue`.** The navigation bar contains the name of the app as a link to the
   start page, the first name of the signed-in person and the sign-out button, which moves here from
   `App.vue`. `App.vue` then becomes a frame, with `<AppNav />` at the top and a `<main>` containing `<RouterView />` below it:

   **★ `src/components/AppNav.vue`** — new file
   <!-- from: tutorial/steps/09-router-guards/src/components/AppNav.vue -->
   ```vue
   <script setup lang="ts">
   import { storeToRefs } from 'pinia'
   import { RouterLink, useRouter } from 'vue-router'
   import { useAuthStore } from '@/stores/auth'

   const auth = useAuthStore()
   const router = useRouter()

   // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
   // the value once, and the navigation would never update.
   const { currentUser } = storeToRefs(auth)

   function handleLogout() {
     auth.logout()
     router.push({ name: 'login' })
   }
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
             @click="handleLogout"
           >
             Sign out
           </button>
         </div>
       </div>
     </header>
   </template>
   ```

   And `src/App.vue`:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/09-router-guards/src/App.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterView } from 'vue-router'
   import AppNav from '@/components/AppNav.vue'
   </script>

   <template>
     <div class="min-h-dvh bg-slate-50">
       <AppNav />
       <main class="mx-auto max-w-3xl p-8">
         <!-- The router renders the view that matches the URL here. -->
         <RouterView />
       </main>
     </div>
   </template>
   ```

### Polish

The navigation bar is the first element that spans the full width of the page. The
`<header class="border-b border-slate-200 bg-white">` covers the whole width, and *inside* it a `div`
uses the same `mx-auto max-w-3xl px-8` as `<main>`. This way the content of the bar lines up with the
content of the page. `ml-auto` on the group on the right pushes it to the far side of the row. On the
outer `div` in `App.vue`, `min-h-dvh bg-slate-50` makes the light grey reach the bottom of the window
even on a short page. The unit `dvh` is the *dynamic* viewport height, which takes the toolbars of
mobile browsers into account.

## What's still simplified

The routes are protected now, but a few things remain open.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Only `role: 'lecturer'` has routes, and trainees land on the 404 page. | The trainee view does not exist yet. | [Chapter 13](13-trainee-dashboard.md) |
| A reload signs you out, and the guard sends you to the sign-in page. | Saving the session comes soon. | [Chapter 12](12-localstorage-composable.md) |
| The guard checks the role but not the academy. | There is only one academy. | [Chapter 15](15-four-academies.md) |
| `AppNav` is a plain bar. | Layout and banner come later. | [Chapter 17](17-tailwind-layout.md) |

## Review

Before you continue, check that your app behaves as follows.

- [ ] Opening `/lecturer/subjects` without signing in takes you to
      `/login?redirect=/lecturer/subjects`.
- [ ] After signing in, you arrive at the page you **originally** wanted, not at your start page.
- [ ] Sign in as an instructor on `/login?redirect=//example.com`. You land on your own start page,
      not on the 404 page.
- [ ] Visiting `/login` while signed in forwards you straight to your own start page.
- [ ] `/does-not-exist` shows the 404 page, even if you are not signed in.
- [ ] After signing out, the back button does not bring you back into the protected view.
- [ ] After signing in, the navigation shows your name immediately. If it appears only after a
      reload, `storeToRefs` is missing.
- [ ] After signing out, opening `/lecturer/subjects` is locked again.

## Commit

Your app now guards its own pages, so save this state.

```bash
git add -A && git commit -m "feat: protect routes with a global guard"
```

## Further reading

- [Concepts: Router](../concepts/07-router.md) explains guards, `meta` and how to extend a library's
  types.
- `reference/src/router/index.ts` shows the finished guard, including the routes for trainees.

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/09-router-guards/`](../../steps/09-router-guards/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 09
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/09-router-guards
```

**5 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  favicon.svg
src/
  assets/
    main.css
  components/
    AppNav.vue ..............     ★ new
    GradeBadge.vue
    StatTile.vue
  data/
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    grades.ts
    strings.ts
  router/
    index.ts ................ ✎ changed
  stores/
    auth.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    LoginView.vue ........... ✎ changed
    NotFoundView.vue ........     ★ new
  App.vue ................... ✎ changed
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

<details><summary><code>src/components/AppNav.vue</code> — new</summary>

```vue
<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

// storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
// the value once, and the navigation would never update.
const { currentUser } = storeToRefs(auth)

function handleLogout() {
  auth.logout()
  router.push({ name: 'login' })
}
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
          @click="handleLogout"
        >
          Sign out
        </button>
      </div>
    </div>
  </header>
</template>
```

</details>

<details open><summary><code>src/router/index.ts</code> — changed</summary>

```diff
 import { createRouter, createWebHistory } from 'vue-router'
+import { useAuthStore } from '@/stores/auth'
+import type { Role } from '@/types/domain'
 
+/**
+ * Declaration merging: TypeScript lets you extend an interface from a foreign
+ * module. That makes `meta` type-safe - `meta: { rolle: 'x' }` is now a compile
+ * error instead of a silent bug.
+ */
+declare module 'vue-router' {
+  interface RouteMeta {
+    /** Reachable without signing in. */
+    public?: boolean
+    /** Only reachable for this role. */
+    role?: Role
+  }
+}
+
 const router = createRouter({
   // HTML5 history: real paths like /lecturer/subjects instead of /#/lecturer/subjects.
   history: createWebHistory(import.meta.env.BASE_URL),
   routes: [
     {
       path: '/login',
       name: 'login',
       component: () => import('@/views/LoginView.vue'),
+      meta: { public: true },
     },
     {
+      // Catch-all entry: the guard below forwards depending on the role.
       path: '/',
+      name: 'home',
       redirect: { name: 'login' },
     },
     {
       path: '/lecturer/subjects',
       name: 'lecturer-subjects',
       // `() => import(...)` loads the view on its first visit only - the build
       // turns it into a separate file (chapter 20 shows it).
       component: () => import('@/views/lecturer/SubjectListView.vue'),
+      meta: { role: 'lecturer' },
     },
     {
       path: '/lecturer/subjects/:subjectId',
       name: 'lecturer-grade-entry',
       // `props: true` passes the route params in as props. The view never
       // calls useRoute() itself and stays testable in isolation.
       props: true,
       component: () => import('@/views/lecturer/GradeEntryView.vue'),
+      meta: { role: 'lecturer' },
     },
+    {
+      path: '/:pathMatch(.*)*',
+      name: 'not-found',
+      component: () => import('@/views/NotFoundView.vue'),
+      meta: { public: true },
+    },
   ],
 })
 
+/** Where a role lands after signing in. */
+function homeRouteFor(role: Role) {
+  // There are no trainee views yet - chapter 13 adds them.
+  return role === 'lecturer' ? { name: 'lecturer-subjects' } : { name: 'not-found' }
+}
+
+/**
+ * One global guard instead of `beforeEnter` per route: the rule ("signed in,
+ * with the right role") applies to everything. Repeat it per route, and the
+ * new route you forget stays unprotected.
+ *
+ * Return value: `true`/nothing = let through, a route object = redirect.
+ */
+router.beforeEach((to) => {
+  // The store may only be fetched *inside* the guard - when this module is
+  // imported, the Pinia instance doesn't exist yet.
+  const auth = useAuthStore()
+
+  if (!auth.isAuthenticated) {
+    if (to.meta.public) return true
+    // Remember the destination, so sign-in can continue straight there.
+    return { name: 'login', query: { redirect: to.fullPath } }
+  }
+
+  const role = auth.role!
+
+  // Signed in, but on login or the catch-all entry -> to your own home route.
+  if (to.name === 'login' || to.name === 'home') {
+    return homeRouteFor(role)
+  }
+
+  // Wrong role -> back to your own home route instead of an error page.
+  if (to.meta.role !== undefined && to.meta.role !== role) {
+    return homeRouteFor(role)
+  }
+
+  return true
+})
+
 export default router
+export { homeRouteFor }
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { ref } from 'vue'
-import { useRouter } from 'vue-router'
+import { useRoute, useRouter } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { accessEntries } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
+import { homeRouteFor } from '@/router'
 
 const auth = useAuthStore()
 const router = useRouter()
+const route = useRoute()
 
 // storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
 // value once, and the connection to the store is gone.
 const { error } = storeToRefs(auth)
 
 const username = ref('')
 const password = ref('')
 const accountsOpen = ref(false)
 
 const accounts = accessEntries()
 
 function handleSubmit() {
   if (!auth.login(username.value, password.value)) {
     password.value = ''
     return
   }
-  // The role doesn't change the destination yet - chapter 09 does that.
-  router.push({ name: 'lecturer-subjects' })
+
+  // `redirect` comes from the guard when someone opened a protected URL
+  // directly. It's a query parameter and therefore controlled from outside, so
+  // accept only a path within this app. `router.push` never leaves the site,
+  // but `window.location` would - and `//example.com` also starts with "/".
+  const redirect = route.query.redirect
+  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
+    router.push(redirect)
+    return
+  }
+
+  router.push(homeRouteFor(auth.role!))
 }
 
 /** Copies an account from the list into both fields. */
 function pickLogin(login: string) {
   username.value = login
   password.value = login
   auth.clearError()
   accountsOpen.value = false
 }
 </script>
 
 <template>
   <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
     <h2 class="text-xl font-semibold">Sign in</h2>
     <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>
 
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
           placeholder="e.g. yoda"
           class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
           @input="auth.clearError()"
         />
       </label>
       <label class="block text-sm font-medium">
         Password
         <input
           v-model="password"
           type="password"
           autocomplete="current-password"
           class="mt-1 block w-full rounded border px-3 py-2"
           :class="error ? 'border-red-500' : 'border-slate-300'"
         />
       </label>
       <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
       <button
         type="submit"
         class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
       >
         Sign in
       </button>
     </form>
 
     <div class="mt-4 border-t border-slate-200 pt-4">
       <button
         type="button"
         class="text-sm text-sky-700 hover:underline"
         :aria-expanded="accountsOpen"
         @click="accountsOpen = !accountsOpen"
       >
         {{ accountsOpen ? 'Hide accounts' : 'Show accounts' }}
       </button>
 
       <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
         <li v-for="entry in accounts" :key="entry.id">
           <button
             type="button"
             class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
             @click="pickLogin(entry.login)"
           >
             <span :class="entry.isLecturer && 'font-medium'">
               {{ entry.isLecturer ? `${entry.name} (instructor)` : entry.name }}
             </span>
             <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
           </button>
         </li>
       </ul>
     </div>
   </div>
 </template>
```

</details>

<details><summary><code>src/views/NotFoundView.vue</code> — new</summary>

```vue
<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="rounded-lg border border-slate-200 bg-white p-8 text-center">
    <p class="font-medium">Page not found</p>
    <p class="mt-1 text-sm text-slate-500">There is nothing at this address.</p>
    <RouterLink
      :to="{ name: 'home' }"
      class="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
    >
      Go to start
    </RouterLink>
  </div>
</template>
```

</details>

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
-import { RouterView, useRouter } from 'vue-router'
-import { useAuthStore } from '@/stores/auth'
-
-const auth = useAuthStore()
-const router = useRouter()
-
-function signOut() {
-  auth.logout()
-  router.push({ name: 'login' })
-}
+import { RouterView } from 'vue-router'
+import AppNav from '@/components/AppNav.vue'
 </script>
 
 <template>
-  <main class="mx-auto max-w-3xl space-y-6 p-8">
-    <div class="flex items-center justify-between">
-      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
-      <button
-        v-if="auth.isAuthenticated"
-        type="button"
-        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
-        @click="signOut"
-      >
-        Sign out
-      </button>
-    </div>
-    <!-- The router renders the view that matches the URL here. -->
-    <RouterView />
-  </main>
+  <div class="min-h-dvh bg-slate-50">
+    <AppNav />
+    <main class="mx-auto max-w-3xl p-8">
+      <!-- The router renders the view that matches the URL here. -->
+      <RouterView />
+    </main>
+  </div>
 </template>
```

</details>

<!-- listing:end -->
